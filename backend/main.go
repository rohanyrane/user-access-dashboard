package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"time"
)

func newHandler(users []User) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/users", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(users); err != nil {
			log.Printf("write /api/users response: %v", err)
		}
	})
	return mux
}

func withStatic(api http.Handler, dir string) http.Handler {
	mux := http.NewServeMux()
	mux.Handle("/api/", api)
	mux.Handle("/", http.FileServer(http.Dir(dir)))
	return mux
}

func main() {
	users, err := parseUsers(usersJSON)
	if err != nil {
		log.Fatal(err)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	handler := newHandler(users)
	if dir := os.Getenv("STATIC_DIR"); dir != "" {
		handler = withStatic(handler, dir)
	}

	server := &http.Server{
		Addr:              ":" + port,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("API listening on http://localhost:%s/api/users", port)
	log.Fatal(server.ListenAndServe())
}
