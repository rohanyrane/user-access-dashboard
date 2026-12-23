package main

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"user-access-dashboard/backend/users"
)

func TestServerRoutesUsers(t *testing.T) {
	list, err := users.Load()
	if err != nil {
		t.Fatal(err)
	}
	handler := newHandler(list)

	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/users", nil))
	if rec.Code != http.StatusOK {
		t.Errorf("GET /api/users = %d, want 200", rec.Code)
	}

	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/other", nil))
	if rec.Code != http.StatusNotFound {
		t.Errorf("GET /api/other = %d, want 404", rec.Code)
	}
}
