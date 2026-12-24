package payment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

const (
	sessionAPIPath    = "/gwprocess/v4/api.php"
	validationAPIPath = "/validator/api/validationserverAPI.php"

	successPath = "/api/v1/payments/sslcommerz/success"
	failPath    = "/api/v1/payments/sslcommerz/fail"
	cancelPath  = "/api/v1/payments/sslcommerz/cancel"
	ipnPath     = "/api/v1/payments/sslcommerz/ipn"
)

type SSLCommerzConfig struct {
	StoreID         string
	StorePassword   string
	BaseURL         string
	CallbackBaseURL string
}

type SSLCommerzClient struct {
	config     SSLCommerzConfig
	httpClient *http.Client
}

type sessionResponse struct {
	Status         string `json:"status"`
	FailedReason   string `json:"failedreason"`
	SessionKey     string `json:"sessionkey"`
	GatewayPageURL string `json:"GatewayPageURL"`
}

func NewSSLCommerzClient(config SSLCommerzConfig) *SSLCommerzClient {
	return &SSLCommerzClient{
		config: config,
		httpClient: &http.Client{
			Timeout: 20 * time.Second,
		},
	}
}

func (c *SSLCommerzClient) CreateSession(
	ctx context.Context,
	input SessionRequest,
) (GatewaySession, error) {
	baseURL, err := c.baseURL()
	if err != nil {
		return GatewaySession{}, err
	}

	callbackURL, err := c.callbackURL()
	if err != nil {
		return GatewaySession{}, err
	}

	form := url.Values{}

	form.Set("store_id", c.config.StoreID)
	form.Set("store_passwd", c.config.StorePassword)

	form.Set("total_amount", formatAmount(input.AmountMinor))
	form.Set("currency", input.Currency)
	form.Set("tran_id", input.TransactionID)

	form.Set("success_url", callbackURL+successPath)
	form.Set("fail_url", callbackURL+failPath)
	form.Set("cancel_url", callbackURL+cancelPath)
	form.Set("ipn_url", callbackURL+ipnPath)

	form.Set("cus_name", truncate(input.CustomerName, 50))
	form.Set("cus_email", truncate(input.CustomerEmail, 50))
	form.Set("cus_add1", truncate(input.CustomerAddress, 50))
	form.Set("cus_city", truncate(input.CustomerCity, 50))
	form.Set("cus_postcode", input.CustomerPostcode)
	form.Set("cus_country", "Bangladesh")
	form.Set("cus_phone", truncate(input.CustomerPhone, 20))

	form.Set("shipping_method", "Courier")
	form.Set("num_of_item", strconv.FormatInt(int64(input.ItemCount), 10))
	form.Set("product_name", truncate(input.ProductName, 255))
	form.Set("product_category", "general")
	form.Set("product_profile", "physical-goods")

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		baseURL+sessionAPIPath,
		strings.NewReader(form.Encode()),
	)
	if err != nil {
		return GatewaySession{}, fmt.Errorf(
			"create sslcommerz session request: %w",
			err,
		)
	}

	request.Header.Set(
		"Content-Type",
		"application/x-www-form-urlencoded",
	)

	response, err := c.httpClient.Do(request)
	if err != nil {
		return GatewaySession{}, fmt.Errorf(
			"send sslcommerz session request: %w",
			err,
		)
	}
	defer response.Body.Close()

	if response.StatusCode < http.StatusOK ||
		response.StatusCode >= http.StatusMultipleChoices {
		return GatewaySession{}, fmt.Errorf(
			"sslcommerz session API returned HTTP %d",
			response.StatusCode,
		)
	}

	var result sessionResponse

	if err := json.NewDecoder(
		io.LimitReader(response.Body, 1<<20),
	).Decode(&result); err != nil {
		return GatewaySession{}, fmt.Errorf(
			"decode sslcommerz session response: %w",
			err,
		)
	}

	if strings.ToUpper(strings.TrimSpace(result.Status)) != "SUCCESS" {
		return GatewaySession{}, fmt.Errorf(
			"%w: %s",
			ErrGatewayRejected,
			truncate(result.FailedReason, 200),
		)
	}

	if strings.TrimSpace(result.SessionKey) == "" ||
		strings.TrimSpace(result.GatewayPageURL) == "" {
		return GatewaySession{}, errors.New(
			"sslcommerz returned an incomplete session",
		)
	}

	gatewayURL, err := url.Parse(result.GatewayPageURL)
	if err != nil {
		return GatewaySession{}, errors.New(
			"sslcommerz returned an invalid gateway URL",
		)
	}

	expectedURL, err := url.Parse(baseURL)
	if err != nil {
		return GatewaySession{}, err
	}

	if gatewayURL.Scheme != "https" ||
		gatewayURL.Host == "" ||
		!strings.EqualFold(gatewayURL.Host, expectedURL.Host) ||
		gatewayURL.User != nil {
		return GatewaySession{}, errors.New(
			"sslcommerz returned an invalid gateway URL",
		)
	}

	return GatewaySession{
		SessionKey: result.SessionKey,
		GatewayURL: result.GatewayPageURL,
	}, nil
}

func (c *SSLCommerzClient) ValidateTransaction(
	ctx context.Context,
	validationID string,
) (ValidationResult, error) {
	validationID = strings.TrimSpace(validationID)
	if validationID == "" {
		return ValidationResult{}, errors.New(
			"missing sslcommerz validation ID",
		)
	}

	baseURL, err := c.baseURL()
	if err != nil {
		return ValidationResult{}, err
	}

	query := url.Values{}
	query.Set("val_id", validationID)
	query.Set("store_id", c.config.StoreID)
	query.Set("store_passwd", c.config.StorePassword)
	query.Set("format", "json")

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodGet,
		baseURL+validationAPIPath+"?"+query.Encode(),
		nil,
	)
	if err != nil {
		return ValidationResult{}, fmt.Errorf(
			"create sslcommerz validation request: %w",
			err,
		)
	}

	response, err := c.httpClient.Do(request)
	if err != nil {
		return ValidationResult{}, fmt.Errorf(
			"send sslcommerz validation request: %w",
			err,
		)
	}
	defer response.Body.Close()

	if response.StatusCode < http.StatusOK ||
		response.StatusCode >= http.StatusMultipleChoices {
		return ValidationResult{}, fmt.Errorf(
			"sslcommerz validation API returned HTTP %d",
			response.StatusCode,
		)
	}

	var result ValidationResult

	if err := json.NewDecoder(
		io.LimitReader(response.Body, 1<<20),
	).Decode(&result); err != nil {
		return ValidationResult{}, fmt.Errorf(
			"decode sslcommerz validation response: %w",
			err,
		)
	}

	return result, nil
}

func (c *SSLCommerzClient) baseURL() (string, error) {
	if strings.TrimSpace(c.config.StoreID) == "" ||
		strings.TrimSpace(c.config.StorePassword) == "" {
		return "", errors.New("sslcommerz credentials are missing")
	}

	rawURL := strings.TrimRight(strings.TrimSpace(c.config.BaseURL), "/")

	parsed, err := url.Parse(rawURL)
	if err != nil ||
		parsed.Scheme != "https" ||
		parsed.Host == "" ||
		parsed.User != nil ||
		parsed.RawQuery != "" ||
		parsed.Fragment != "" ||
		(parsed.Path != "" && parsed.Path != "/") {
		return "", errors.New("invalid sslcommerz base URL")
	}

	return rawURL, nil
}

func (c *SSLCommerzClient) callbackURL() (string, error) {
	rawURL := strings.TrimRight(
		strings.TrimSpace(c.config.CallbackBaseURL),
		"/",
	)

	parsed, err := url.Parse(rawURL)
	if err != nil ||
		parsed.Scheme != "https" ||
		parsed.Host == "" ||
		parsed.User != nil ||
		parsed.RawQuery != "" ||
		parsed.Fragment != "" ||
		(parsed.Path != "" && parsed.Path != "/") {
		return "", errors.New("invalid sslcommerz callback base URL")
	}

	return rawURL, nil
}

func formatAmount(amountMinor int64) string {
	return fmt.Sprintf("%d.%02d", amountMinor/100, amountMinor%100)
}

func parseAmountMinor(value string) (int64, error) {
	parts := strings.Split(strings.TrimSpace(value), ".")

	if len(parts) > 2 || parts[0] == "" {
		return 0, errors.New("invalid payment amount")
	}

	whole, err := strconv.ParseInt(parts[0], 10, 64)
	if err != nil || whole < 0 {
		return 0, errors.New("invalid payment amount")
	}

	fraction := "00"

	if len(parts) == 2 {
		fraction = parts[1]

		if len(fraction) == 1 {
			fraction += "0"
		}

		if len(fraction) != 2 {
			return 0, errors.New("invalid payment amount precision")
		}
	}

	cents, err := strconv.ParseInt(fraction, 10, 64)
	if err != nil || cents < 0 {
		return 0, errors.New("invalid payment amount fraction")
	}

	const maxInt64 = int64(^uint64(0) >> 1)

	if whole > (maxInt64-cents)/100 {
		return 0, errors.New("payment amount overflow")
	}

	return whole*100 + cents, nil
}

func truncate(value string, maxRunes int) string {
	runes := []rune(strings.TrimSpace(value))

	if len(runes) > maxRunes {
		runes = runes[:maxRunes]
	}

	return string(runes)
}
