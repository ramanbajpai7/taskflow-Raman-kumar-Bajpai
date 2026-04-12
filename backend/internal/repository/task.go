package repository

import (
	"context"
	"fmt"
	"math"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/taskflow/backend/internal/model"
)

type TaskRepo struct {
	db *pgxpool.Pool
}

func NewTaskRepo(db *pgxpool.Pool) *TaskRepo {
	return &TaskRepo{db: db}
}

func (r *TaskRepo) Create(ctx context.Context, t *model.Task) error {
	query := `
		INSERT INTO tasks (title, description, status, priority, project_id, assignee_id, due_date, created_by)
		VALUES ($1, $2, COALESCE($3::task_status, 'todo'), COALESCE($4::task_priority, 'medium'), $5, $6, $7::date, $8)
		RETURNING id, status, priority, created_at, updated_at`
	return r.db.QueryRow(ctx, query,
		t.Title, t.Description, nilIfEmpty(t.Status), nilIfEmpty(t.Priority),
		t.ProjectID, t.AssigneeID, t.DueDate, t.CreatedBy,
	).Scan(&t.ID, &t.Status, &t.Priority, &t.CreatedAt, &t.UpdatedAt)
}

func (r *TaskRepo) GetByID(ctx context.Context, id string) (*model.Task, error) {
	t := &model.Task{}
	query := `
		SELECT id, title, description, status::text, priority::text, project_id,
		       assignee_id, due_date::text, created_by, created_at, updated_at
		FROM tasks WHERE id = $1`
	err := r.db.QueryRow(ctx, query, id).
		Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Priority,
			&t.ProjectID, &t.AssigneeID, &t.DueDate, &t.CreatedBy, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("task not found: %w", err)
	}
	return t, nil
}

func (r *TaskRepo) ListByProject(ctx context.Context, projectID string, status, assignee string, page, limit int) ([]model.Task, int, error) {
	var conditions []string
	var args []interface{}
	argIdx := 1

	conditions = append(conditions, fmt.Sprintf("project_id = $%d", argIdx))
	args = append(args, projectID)
	argIdx++

	if status != "" {
		conditions = append(conditions, fmt.Sprintf("status = $%d::task_status", argIdx))
		args = append(args, status)
		argIdx++
	}
	if assignee != "" {
		conditions = append(conditions, fmt.Sprintf("assignee_id = $%d", argIdx))
		args = append(args, assignee)
		argIdx++
	}

	where := strings.Join(conditions, " AND ")

	// Count
	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM tasks WHERE %s", where)
	var total int
	if err := r.db.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * limit
	query := fmt.Sprintf(`
		SELECT id, title, description, status::text, priority::text, project_id,
		       assignee_id, due_date::text, created_by, created_at, updated_at
		FROM tasks WHERE %s
		ORDER BY
			CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
			created_at DESC
		LIMIT $%d OFFSET $%d`, where, argIdx, argIdx+1)

	args = append(args, limit, offset)
	rows, err := r.db.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var tasks []model.Task
	for rows.Next() {
		var t model.Task
		if err := rows.Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Priority,
			&t.ProjectID, &t.AssigneeID, &t.DueDate, &t.CreatedBy, &t.CreatedAt, &t.UpdatedAt); err != nil {
			return nil, 0, err
		}
		tasks = append(tasks, t)
	}

	totalPages := int(math.Ceil(float64(total) / float64(limit)))
	return tasks, totalPages, nil
}

func (r *TaskRepo) Update(ctx context.Context, id string, req model.UpdateTaskRequest) (*model.Task, error) {
	t := &model.Task{}
	query := `
		UPDATE tasks SET
			title       = COALESCE($1, title),
			description = COALESCE($2, description),
			status      = COALESCE($3::task_status, status),
			priority    = COALESCE($4::task_priority, priority),
			assignee_id = CASE WHEN $5::text = '' THEN NULL WHEN $5::text IS NOT NULL THEN $5::uuid ELSE assignee_id END,
			due_date    = CASE WHEN $6::text = '' THEN NULL WHEN $6::text IS NOT NULL THEN $6::date ELSE due_date END,
			updated_at  = NOW()
		WHERE id = $7
		RETURNING id, title, description, status::text, priority::text, project_id,
		          assignee_id, due_date::text, created_by, created_at, updated_at`
	err := r.db.QueryRow(ctx, query,
		req.Title, req.Description, req.Status, req.Priority,
		req.AssigneeID, req.DueDate, id,
	).Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Priority,
		&t.ProjectID, &t.AssigneeID, &t.DueDate, &t.CreatedBy, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("update task: %w", err)
	}
	return t, nil
}

func (r *TaskRepo) Delete(ctx context.Context, id string) error {
	cmd, err := r.db.Exec(ctx, `DELETE FROM tasks WHERE id = $1`, id)
	if err != nil {
		return err
	}
	if cmd.RowsAffected() == 0 {
		return fmt.Errorf("task not found")
	}
	return nil
}

func (r *TaskRepo) ListByProjectSimple(ctx context.Context, projectID string) ([]model.Task, error) {
	query := `
		SELECT id, title, description, status::text, priority::text, project_id,
		       assignee_id, due_date::text, created_by, created_at, updated_at
		FROM tasks WHERE project_id = $1
		ORDER BY created_at DESC`
	rows, err := r.db.Query(ctx, query, projectID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tasks []model.Task
	for rows.Next() {
		var t model.Task
		if err := rows.Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Priority,
			&t.ProjectID, &t.AssigneeID, &t.DueDate, &t.CreatedBy, &t.CreatedAt, &t.UpdatedAt); err != nil {
			return nil, err
		}
		tasks = append(tasks, t)
	}
	return tasks, nil
}

func nilIfEmpty(s string) interface{} {
	if s == "" {
		return nil
	}
	return s
}
