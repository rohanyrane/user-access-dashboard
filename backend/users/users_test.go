package users

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHandlerReturnsUsers(t *testing.T) {
	list, err := Load()
	if err != nil {
		t.Fatalf("embedded data is invalid: %v", err)
	}

	rec := httptest.NewRecorder()
	Handler(list).ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/users", nil))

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

func TestHandlerRejectsOtherMethods(t *testing.T) {
	rec := httptest.NewRecorder()
	Handler(nil).ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/users", nil))

	if rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("status = %d, want 405", rec.Code)
	}
	if got := rec.Header().Get("Allow"); got != "GET, HEAD" {
		t.Errorf("Allow = %q, want GET, HEAD", got)
	}
}

func TestParseRejectsBadInput(t *testing.T) {
	tests := map[string]string{
		"malformed JSON":  `[{`,
		"missing date":    `[{"id":1,"createDate":"2020-01-01","passwordChangedDate":"2020-01-01"}]`,
		"impossible date": `[{"id":1,"createDate":"2020-02-31","passwordChangedDate":"2020-01-01","lastAccessDate":"2020-01-01"}]`,
	}
	for name, input := range tests {
		t.Run(name, func(t *testing.T) {
			if _, err := Parse([]byte(input)); err == nil {
				t.Error("expected an error")
			}
		})
	}
}
