package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestGetUsers(t *testing.T) {
	users, err := parseUsers(usersJSON)
	if err != nil {
		t.Fatalf("embedded data is invalid: %v", err)
	}

	rec := httptest.NewRecorder()
	newHandler(users).ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/users", nil))

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if got := rec.Header().Get("Content-Type"); got != "application/json" {
		t.Errorf("Content-Type = %q, want application/json", got)
	}

	var body []map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if len(body) != 8 {
		t.Fatalf("got %d users, want 8", len(body))
	}
	want := map[string]any{
		"id":                  float64(1),
		"name":                "Foo Bar1",
		"createDate":          "2020-10-01",
		"passwordChangedDate": "2021-10-01",
		"lastAccessDate":      "2025-01-04",
		"mfaEnabled":          true,
	}
	for key, value := range want {
		if body[0][key] != value {
			t.Errorf("users[0].%s = %v, want %v", key, body[0][key], value)
		}
	}
}

func TestUsersRejectsOtherMethods(t *testing.T) {
	rec := httptest.NewRecorder()
	newHandler(nil).ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/users", nil))

	if rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("status = %d, want 405", rec.Code)
	}
}

func TestParseUsersRejectsBadInput(t *testing.T) {
	tests := map[string]string{
		"malformed JSON":  `[{`,
		"missing date":    `[{"id":1,"createDate":"2020-01-01","passwordChangedDate":"2020-01-01"}]`,
		"impossible date": `[{"id":1,"createDate":"2020-02-31","passwordChangedDate":"2020-01-01","lastAccessDate":"2020-01-01"}]`,
	}
	for name, input := range tests {
		t.Run(name, func(t *testing.T) {
			if _, err := parseUsers([]byte(input)); err == nil {
				t.Error("expected an error")
			}
		})
	}
}

func TestWithStaticServesAppAndAPI(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("<h1>app</h1>"), 0o644); err != nil {
		t.Fatal(err)
	}
	handler := withStatic(newHandler(nil), dir)

	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/", nil))
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "app") {
		t.Errorf("GET / = %d %q, want the index page", rec.Code, rec.Body.String())
	}

	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/users", nil))
	if rec.Code != http.StatusOK {
		t.Errorf("GET /api/users = %d, want 200", rec.Code)
	}
}
