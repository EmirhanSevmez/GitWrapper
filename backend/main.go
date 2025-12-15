package main

import (
	"bytes"
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/joho/godotenv"
	"github.com/redis/go-redis/v9"
)

// GraphQLRequest defines the payload for the GraphQL API
type GraphQLRequest struct {
	Query     string                 `json:"query"`
	Variables map[string]interface{} `json:"variables"`
}

// GitHubResponse defines the structure of the data returned by GitHub
type GitHubResponse struct {
	Data struct {
		User *struct {
			CreatedAt string `json:"createdAt"`
			Name      string `json:"name"`
			Login     string `json:"login"`
			AvatarURL string `json:"avatarUrl"`

			ContributionsCollection struct {
				TotalCommitContributions            int `json:"totalCommitContributions"`
				TotalPullRequestContributions       int `json:"totalPullRequestContributions"`
				TotalPullRequestReviewContributions int `json:"totalPullRequestReviewContributions"`
				TotalIssueContributions             int `json:"totalIssueContributions"`
				ContributionCalendar                struct {
					TotalContributions int `json:"totalContributions"`
					Weeks              []struct {
						ContributionDays []struct {
							Color             string `json:"color"`
							ContributionCount int    `json:"contributionCount"`
							Date              string `json:"date"`
							Weekday           int    `json:"weekday"`
						} `json:"contributionDays"`
					} `json:"weeks"`
				} `json:"contributionCalendar"`
			} `json:"contributionsCollection"`

			Repositories struct {
				Nodes []struct {
					Name            string `json:"name"`
					StargazerCount  int    `json:"stargazerCount"`
					PrimaryLanguage struct {
						Name  string `json:"name"`
						Color string `json:"color"`
					} `json:"primaryLanguage"`
				} `json:"nodes"`
			} `json:"repositories"`
		} `json:"user"`
	} `json:"data"`
	Errors []struct {
		Message string `json:"message"`
	} `json:"errors"`
}

var ctx = context.Background()

func main() {
	// 1. Load env
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: .env file not found")
	}

	githubToken := os.Getenv("GITHUB_TOKEN")
	redisURL := os.Getenv("REDIS_URL")
	port := os.Getenv("PORT")
	if port == "" {
		port = "3000"
	}

	if githubToken == "" {
		log.Fatal("GITHUB_TOKEN is required")
	}
	if redisURL == "" {
		log.Fatal("REDIS_URL is required")
	}

	// 2. Redis Setup
	opt, err := redis.ParseURL(redisURL)
	if err != nil {
		log.Fatalf("Invalid Redis URL: %v", err)
	}
	rdb := redis.NewClient(opt)

	// Verify Redis connection
	if _, err := rdb.Ping(ctx).Result(); err != nil {
		log.Fatalf("Failed to connect to Redis: %v", err)
	}
	log.Println("Connected to Redis")

	// 3. Fiber App
	app := fiber.New()
	app.Use(cors.New(cors.Config{
		AllowOrigins: os.Getenv("ALLOWED_ORIGIN"),
		AllowHeaders: "Origin, Content-Type, Accept",
	}))

	// 4. Endpoint
	app.Get("/:username", func(c *fiber.Ctx) error {
		username := c.Params("username")
		cacheKey := "github_wrapped_v4:" + username // Bump version for 2025 data

		// Check Cache
		val, err := rdb.Get(ctx, cacheKey).Result()
		if err == nil {
			c.Set("X-Cache", "HIT")
			c.Set("Content-Type", "application/json")
			return c.SendString(val)
		} else if err != redis.Nil {
			log.Printf("Redis error reading key %s: %v", cacheKey, err)
		}

		// Fetch from GitHub
		// Deep Dive Query with 2025 Date Range
		query := `
        query($login: String!) { 
            user(login: $login) { 
                createdAt
                name 
                login
                avatarUrl 
                contributionsCollection(from: "2025-01-01T00:00:00Z", to: "2025-12-31T23:59:59Z") { 
                    totalCommitContributions
                    totalPullRequestContributions
                    totalPullRequestReviewContributions
                    totalIssueContributions
                    contributionCalendar { 
                        totalContributions 
                        weeks {
                            contributionDays {
                                color
                                contributionCount
                                date
                                weekday
                            }
                        }
                    } 
                } 
                repositories(first: 6, orderBy: {field: STARGAZERS, direction: DESC}) { 
                    nodes { 
                        name 
                        stargazerCount 
                        primaryLanguage {
                            name
                            color
                        } 
                    } 
                } 
            } 
        }`

		reqBody, _ := json.Marshal(GraphQLRequest{
			Query: query,
			Variables: map[string]interface{}{
				"login": username,
			},
		})

		req, _ := http.NewRequest("POST", "https://api.github.com/graphql", bytes.NewBuffer(reqBody))
		req.Header.Set("Authorization", "Bearer "+githubToken)
		req.Header.Set("Content-Type", "application/json")

		client := &http.Client{Timeout: 10 * time.Second}
		resp, err := client.Do(req)
		if err != nil {
			log.Printf("GitHub API request failed: %v", err)
			return c.Status(500).SendString("GitHub API error")
		}
		defer resp.Body.Close()

		if resp.StatusCode != 200 {
			log.Printf("GitHub API returned status: %d", resp.StatusCode)
			return c.Status(resp.StatusCode).SendString("GitHub API returned error")
		}

		var gqlResp GitHubResponse
		if err := json.NewDecoder(resp.Body).Decode(&gqlResp); err != nil {
			log.Printf("Failed to decode GitHub response: %v", err)
			return c.Status(500).SendString("Failed to parse GitHub response")
		}

		if len(gqlResp.Errors) > 0 {
			log.Printf("GraphQL errors: %v", gqlResp.Errors)
			return c.Status(404).JSON(gqlResp.Errors)
		}

		if gqlResp.Data.User == nil {
			return c.Status(404).SendString("User not found")
		}

		// Save to Redis
		jsonBytes, _ := json.Marshal(gqlResp.Data.User)
		if err := rdb.Set(ctx, cacheKey, jsonBytes, 24*time.Hour).Err(); err != nil {
			log.Printf("Failed to cache to Redis: %v", err)
		}

		c.Set("X-Cache", "MISS")
		return c.JSON(gqlResp.Data.User)
	})

	log.Printf("Server starting on port %s", port)
	log.Fatal(app.Listen(":" + port))
}
