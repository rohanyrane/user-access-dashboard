package handler

import (
	"log"
	"net/http"

	"user-access-dashboard/backend/users"
)

var list, loadErr = users.Load()

func Handler(w http.ResponseWriter, r *http.Request) {
	if loadErr != nil {
		log.Printf("load users: %v", loadErr)
		http.Error(w, "user data is invalid", http.StatusInternalServerError)
		return
	}
	users.Handler(list).ServeHTTP(w, r)
}
