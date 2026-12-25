package commands

import (
	"context"
	"database/sql"
	"fmt"
	"html"
	"regexp"
	"strings"

	"go.laravel.com/console"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

var legacyTagPattern = regexp.MustCompile(`<[^>]*>`)

func legacyPlainText(value string) string {
	return strings.TrimSpace(html.UnescapeString(legacyTagPattern.ReplaceAllString(value, "")))
}

func importPatientDiaries(ctx context.Context, src *sql.DB, patientMap map[string]int64, c *console.Console) error {
	existing, err := existingLegacyIDs(ctx, "patient_diaries")
	if err != nil {
		return err
	}
	rows, err := src.QueryContext(ctx, `
		SELECT id, mr, title, content,
		       DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s'),
		       DATE_FORMAT(updated_at, '%Y-%m-%d %H:%i:%s')
		FROM mobile_record ORDER BY id`)
	if err != nil {
		return fmt.Errorf("query patient diaries: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID                             int64
			mr, title, content, created, updated sql.NullString
		)
		if err := rows.Scan(&legacyID, &mr, &title, &content, &created, &updated); err != nil {
			return err
		}
		patientID, ok := patientMap[strings.TrimSpace(mr.String)]
		if _, done := existing[legacyID]; done || !ok {
			continue
		}
		diary := models.PatientDiary{
			PatientID: patientID,
			Title:     legacyString(title),
			Content:   legacyString(content),
			LegacyID:  &legacyID,
		}
		if at := parseLegacyTime(created.String); at != nil {
			diary.CreatedAt, diary.UpdatedAt = *at, *at
		}
		if at := parseLegacyTime(updated.String); at != nil {
			diary.UpdatedAt = *at
		}
		if err := model.Create(ctx, &diary); err != nil {
			return fmt.Errorf("create patient diary %d: %w", legacyID, err)
		}
		imported++
	}
	c.Line(fmt.Sprintf("Patient diaries: %d baru diimpor", imported))
	return rows.Err()
}

func importAnnouncements(ctx context.Context, src *sql.DB, c *console.Console) error {
	existing, err := existingLegacyIDs(ctx, "announcements")
	if err != nil {
		return err
	}
	rows, err := src.QueryContext(ctx, `
		SELECT id, berita, isactive, DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s')
		FROM berita ORDER BY id`)
	if err != nil {
		return fmt.Errorf("query announcements: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID      int64
			body, created sql.NullString
			active        sql.NullBool
		)
		if err := rows.Scan(&legacyID, &body, &active, &created); err != nil {
			return err
		}
		text := legacyPlainText(body.String)
		if _, done := existing[legacyID]; done || text == "" {
			continue
		}
		item := models.Announcement{Title: "Pengumuman", Body: text, IsActive: true, LegacyID: &legacyID}
		if at := parseLegacyTime(created.String); at != nil {
			item.CreatedAt, item.UpdatedAt = *at, *at
		}
		if err := model.Create(ctx, &item); err != nil {
			return fmt.Errorf("create announcement %d: %w", legacyID, err)
		}
		if !active.Bool {
			if err := model.Update(ctx, &item, db.Values{"is_active": false}); err != nil {
				return err
			}
		}
		imported++
	}
	c.Line(fmt.Sprintf("Announcements: %d baru diimpor", imported))
	return rows.Err()
}

func importFeedbacks(ctx context.Context, src *sql.DB, userMap map[int64]int64, c *console.Console) error {
	feedbackMap, err := existingLegacyIDs(ctx, "feedbacks")
	if err != nil {
		return err
	}
	rows, err := src.QueryContext(ctx, `
		SELECT feedback_id, user_id, kategori, isi, is_new, DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s')
		FROM feedback ORDER BY feedback_id`)
	if err != nil {
		return fmt.Errorf("query feedbacks: %w", err)
	}
	defer rows.Close()

	owners := make(map[int64]int64)
	imported := 0
	for rows.Next() {
		var (
			legacyID, legacyUserID int64
			category, message      string
			isNew                  sql.NullBool
			created                sql.NullString
		)
		if err := rows.Scan(&legacyID, &legacyUserID, &category, &message, &isNew, &created); err != nil {
			return err
		}
		userID, ok := userMap[legacyUserID]
		if !ok {
			continue
		}
		owners[legacyID] = userID
		if _, done := feedbackMap[legacyID]; done {
			continue
		}
		feedback := models.Feedback{
			UserID:   userID,
			Category: category,
			Message:  legacyPlainText(message),
			Status:   models.FeedbackStatusOpen,
			LegacyID: &legacyID,
		}
		if isNew.Bool {
			feedback.Status = models.FeedbackStatusReplied
		}
		if at := parseLegacyTime(created.String); at != nil {
			feedback.CreatedAt, feedback.UpdatedAt = *at, *at
		}
		if err := model.Create(ctx, &feedback); err != nil {
			return fmt.Errorf("create feedback %d: %w", legacyID, err)
		}
		feedbackMap[legacyID] = feedback.ID
		imported++
	}
	if err := rows.Err(); err != nil {
		return err
	}

	replies, err := importFeedbackReplies(ctx, src, feedbackMap, owners)
	if err != nil {
		return err
	}
	c.Line(fmt.Sprintf("Feedbacks: %d baru diimpor, %d balasan", imported, replies))
	return nil
}

func importFeedbackReplies(ctx context.Context, src *sql.DB, feedbackMap, owners map[int64]int64) (int, error) {
	existing, err := existingLegacyIDs(ctx, "feedback_replies")
	if err != nil {
		return 0, err
	}

	// Legacy replies only record whether an admin wrote them, not which one.
	type idRow struct {
		ID int64 `db:"id"`
	}
	admins, err := db.Select[idRow](ctx, "SELECT id FROM users WHERE role = ? ORDER BY id LIMIT 1", models.UserRoleAdmin)
	if err != nil {
		return 0, err
	}

	rows, err := src.QueryContext(ctx, `
		SELECT reply_id, feedback_id, is_admin, isi, DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s')
		FROM feedback_reply ORDER BY reply_id`)
	if err != nil {
		return 0, fmt.Errorf("query feedback replies: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID, legacyFeedbackID int64
			isAdmin                    bool
			message                    string
			created                    sql.NullString
		)
		if err := rows.Scan(&legacyID, &legacyFeedbackID, &isAdmin, &message, &created); err != nil {
			return 0, err
		}
		feedbackID, ok := feedbackMap[legacyFeedbackID]
		if _, done := existing[legacyID]; done || !ok {
			continue
		}
		userID := owners[legacyFeedbackID]
		if isAdmin && len(admins) > 0 {
			userID = admins[0].ID
		}
		reply := models.FeedbackReply{
			FeedbackID: feedbackID,
			UserID:     userID,
			IsAdmin:    isAdmin,
			Message:    legacyPlainText(message),
			LegacyID:   &legacyID,
		}
		if at := parseLegacyTime(created.String); at != nil {
			reply.CreatedAt, reply.UpdatedAt = *at, *at
		}
		if err := model.Create(ctx, &reply); err != nil {
			return 0, fmt.Errorf("create feedback reply %d: %w", legacyID, err)
		}
		imported++
	}

	return imported, rows.Err()
}
