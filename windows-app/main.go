// Loud Upstairs for Windows. Keeps the game in the user's app data folder, looks for a newer build
// each time it starts, and opens the game in its own window with Edge or Chrome.
package main

import (
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// The build copies index.html, version.txt and the sound folder here first.
//
//go:embed game
var packed embed.FS

var updateBase = "https://raw.githubusercontent.com/NabekiaGames/Loud-Upstairs/main" // folder with version.txt and the game

const (
	name  = "Loud Upstairs"
	title = "<title>Loud Upstairs</title>"
)

// version.txt: the build number and the sha256 of index.html, then one line per sound file with its sha256
type list struct {
	build int
	names []string
	sums  map[string]string
}

var safeName = regexp.MustCompile(`^(index\.html|sound/[a-z0-9]+\.js)$`)

func parse(b []byte) (l list, ok bool) {
	l.sums = map[string]string{}
	for i, line := range strings.Split(strings.TrimSpace(string(b)), "\n") {
		f := strings.Fields(line)
		if len(f) != 2 {
			return l, false
		}
		file, sum := f[1], strings.ToLower(f[0])
		if i == 0 {
			n, err := strconv.Atoi(f[0])
			if err != nil || n < 1 {
				return l, false
			}
			l.build, file, sum = n, "index.html", strings.ToLower(f[1])
		}
		if !safeName.MatchString(file) || len(sum) != 64 {
			return l, false
		}
		l.names, l.sums[file] = append(l.names, file), sum
	}
	return l, l.build > 0 && len(l.names) > 1
}

func hash(b []byte) string { s := sha256.Sum256(b); return hex.EncodeToString(s[:]) }

func get(url string, wait time.Duration, limit int64) ([]byte, error) {
	r, err := (&http.Client{Timeout: wait}).Get(url)
	if err != nil {
		return nil, err
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, fmt.Errorf("status %d", r.StatusCode)
	}
	return io.ReadAll(io.LimitReader(r.Body, limit))
}

// save writes through a temporary file, so a crash never leaves half a file behind
func save(path string, b []byte) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	tmp := path + ".new"
	if err := os.WriteFile(tmp, b, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}

// install fetches every file that is missing or different, checks all of them, and only then puts them in place.
// index.html and version.txt go last.
func install(dir string, l list, note []byte, fetch func(string) ([]byte, error)) error {
	fresh := map[string][]byte{}
	for _, n := range l.names {
		if b, err := os.ReadFile(filepath.Join(dir, filepath.FromSlash(n))); err == nil && hash(b) == l.sums[n] {
			continue
		}
		b, err := fetch(n)
		if err != nil {
			return err
		}
		if hash(b) != l.sums[n] || (n == "index.html" && !strings.Contains(string(b), title)) {
			return fmt.Errorf("%s arrived damaged", n)
		}
		fresh[n] = b
	}
	for i := len(l.names) - 1; i >= 0; i-- { // index.html is first in the list, so it is written last
		if b, ok := fresh[l.names[i]]; ok {
			if err := save(filepath.Join(dir, filepath.FromSlash(l.names[i])), b); err != nil {
				return err
			}
		}
	}
	return save(filepath.Join(dir, "version.txt"), note)
}

// prepare makes sure the newest build is on disk and returns its path and number
func prepare(dir, base string) (string, int, error) {
	page := filepath.Join(dir, "index.html")
	mineNote, err := packed.ReadFile("game/version.txt")
	if err != nil {
		return "", 0, err
	}
	mine, ok := parse(mineNote)
	if !ok {
		return "", 0, fmt.Errorf("this download is damaged")
	}
	have := 0
	if b, err := os.ReadFile(filepath.Join(dir, "version.txt")); err == nil {
		if l, ok := parse(b); ok {
			have = l.build
			for _, n := range l.names { // a missing file means putting this program's copy back
				if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(n))); err != nil {
					have = 0
				}
			}
		}
	}
	if have < mine.build {
		if err := install(dir, mine, mineNote, func(n string) ([]byte, error) { return fs.ReadFile(packed, "game/"+n) }); err != nil {
			return "", 0, err
		}
		have = mine.build
	}
	if strings.HasPrefix(base, "https://") || strings.HasPrefix(base, "http://127.0.0.1") {
		if b, err := get(base+"/version.txt", 3*time.Second, 1<<16); err == nil {
			if l, ok := parse(b); ok && l.build > have {
				if install(dir, l, b, func(n string) ([]byte, error) { return get(base+"/"+n, 25*time.Second, 16<<20) }) == nil {
					have = l.build
				}
			}
		}
	}
	return page, have, nil
}

func fileURL(p string) string {
	p = filepath.ToSlash(p)
	if !strings.HasPrefix(p, "/") {
		p = "/" + p
	}
	return "file://" + strings.NewReplacer("%", "%25", " ", "%20", "#", "%23", "?", "%3F").Replace(p)
}

func main() {
	root, err := os.UserConfigDir()
	if v := os.Getenv("LOCALAPPDATA"); v != "" {
		root = v
	} else if err != nil {
		root = os.TempDir()
	}
	root = filepath.Join(root, name)
	page, n, err := prepare(filepath.Join(root, "game"), updateBase)
	if err != nil {
		tell(name + " could not start: " + err.Error())
		return
	}
	if len(os.Args) > 1 && os.Args[1] == "--check" { // for testing: prepare only
		fmt.Println(n, page)
		return
	}
	for _, b := range browsers() {
		if _, err := os.Stat(b); err != nil {
			continue
		}
		c := exec.Command(b, "--app="+fileURL(page), "--user-data-dir="+filepath.Join(root, "window"), "--window-size=1280,860", "--no-first-run", "--no-default-browser-check")
		if c.Start() == nil {
			return
		}
	}
	if err := openAny(page); err != nil {
		tell("No web browser was found to show the game.")
	}
}
