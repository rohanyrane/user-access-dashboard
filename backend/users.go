package main

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"time"
)

//go:embed users.json
var usersJSON []byte

type User struct {
	ID                  int    `json:"id"`
	Name                string `json:"name"`
	CreateDate          string `json:"createDate"`
	PasswordChangedDate string `json:"passwordChangedDate"`
	LastAccessDate      string `json:"lastAccessDate"`
	MFAEnabled          bool   `json:"mfaEnabled"`
}

func parseUsers(data []byte) ([]User, error) {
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
