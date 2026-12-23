package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"user-access-dashboard/backend/users"
)

func newHandler(list []users.User) http.Handler {
	mux := http.NewServeMux()
	mux.Handle("/api/users", users.Handler(list))
	return mux
}

func main() {
	list, err := users.Load()
	if err != nil {
		log.Fatal(err)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	server := &http.Server{
		Addr:              ":" + port,
		Handler:           newHandler(list),
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("API listening on http://localhost:%s/api/users", port)
	log.Fatal(server.ListenAndServe())
}
