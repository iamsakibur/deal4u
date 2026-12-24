package config

import (
	"errors"
	"strconv"
)

type Config struct {
	HTTPAddr                  string
	DatabaseURL               string
	DBMaxConns                int32
	AuthCookieSecure          bool
	CORSOrigin                string
	SSLCOMMERZStoreID         string
	SSLCOMMERZStorePassword   string
	SSLCOMMERZBaseURL         string
	SSLCOMMERZCallbackBaseURL string
}

func Load() (Config, error) {
	cfg := Config{
		HTTPAddr:                  getEnv("HTTP_ADDR", ":8080"),
		DatabaseURL:               getEnv("DATABASE_URL", ""),
		CORSOrigin:                getEnv("CORS_ORIGIN", "http://localhost:3000"),
		SSLCOMMERZStoreID:         getEnv("SSLCOMMERZ_STORE_ID", ""),
		SSLCOMMERZStorePassword:   getEnv("SSLCOMMERZ_STORE_PASSWORD", ""),
		SSLCOMMERZBaseURL:         getEnv("SSLCOMMERZ_BASE_URL", "https://sandbox.sslcommerz.com"),
		SSLCOMMERZCallbackBaseURL: getEnv("SSLCOMMERZ_CALLBACK_BASE_URL", ""),
	}

	if cfg.DatabaseURL == "" {
		return Config{}, errors.New("DATABASE_URL is required")
	}

	maxConns, err := strconv.ParseInt(
		getEnv("DB_MAX_CONNS", "20"),
		10,
		32,
	)
	if err != nil || maxConns < 1 {
		return Config{}, errors.New("DB_MAX_CONNS must be a positive integer")
	}
	cfg.DBMaxConns = int32(maxConns)

	cookieSecure, err := strconv.ParseBool(
		getEnv("AUTH_COOKIE_SECURE", "false"),
	)
	if err != nil {
		return Config{}, errors.New("AUTH_COOKIE_SECURE must be a boolean")
	}
	cfg.AuthCookieSecure = cookieSecure

	return cfg, nil
}
