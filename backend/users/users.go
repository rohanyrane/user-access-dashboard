package users

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"
)

//go:embed users.json
var data []byte

type User struct {
	ID                  int    `json:"id"`
	Name                string `json:"name"`
	CreateDate          string `json:"createDate"`
	PasswordChangedDate string `json:"passwordChangedDate"`
	LastAccessDate      string `json:"lastAccessDate"`
	MFAEnabled          bool   `json:"mfaEnabled"`
}

func Load() ([]User, error) {
	return Parse(data)
}

func Parse(data []byte) ([]User, error) {
	var users []User
	if err := json.Unmarshal(data, &users); err != nil {
		return nil, fmt.Errorf("decode users: %w", err)
	}
	for _, u := range users {
		for _, date := range []string{u.CreateDate, u.PasswordChangedDate, u.LastAccessDate} {
			if _, err := time.Parse(time.DateOnly, date); err != nil {
				return nil, fmt.Errorf("user %d (%s): %w", u.ID, u.Name, err)
			}
		}
	}
	return users, nil
}

func Handler(users []User) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(users); err != nil {
			log.Printf("write /api/users response: %v", err)
		}
	})
}
