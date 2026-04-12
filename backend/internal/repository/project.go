package repository

import (
	"context"
	"fmt"
	"math"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/taskflow/backend/internal/model"
)

type ProjectRepo struct {
	db *pgxpool.Pool
}

func NewProjectRepo(db *pgxpool.Pool) *ProjectRepo {
	return &ProjectRepo{db: db}
}

func (r *ProjectRepo) Create(ctx context.Context, p *model.Project) error {
	query := `INSERT INTO projects (name, description, owner_id) VALUES ($1, $2, $3) RETURNING id, created_at`
	return r.db.QueryRow(ctx, query, p.Name, p.Description, p.OwnerID).
		Scan(&p.ID, &p.CreatedAt)
}

func (r *ProjectRepo) GetByID(ctx context.Context, id string) (*model.Project, error) {
	p := &model.Project{}
	query := `SELECT id, name, description, owner_id, created_at FROM projects WHERE id = $1`
	err := r.db.QueryRow(ctx, query, id).
		Scan(&p.ID, &p.Name, &p.Description, &p.OwnerID, &p.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("project not found: %w", err)
	}
	return p, nil
}

func (r *ProjectRepo) ListByUser(ctx context.Context, userID string, page, limit int) ([]model.Project, int, error) {
	// Count total
	countQuery := `
		SELECT COUNT(DISTINCT p.id) FROM projects p
		LEFT JOIN tasks t ON t.project_id = p.id
		WHERE p.owner_id = $1 OR t.assignee_id = $1`
	var total int
	if err := r.db.QueryRow(ctx, countQuery, userID).Scan(&total); err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * limit
	query := `
		SELECT DISTINCT p.id, p.name, p.description, p.owner_id, p.created_at
		FROM projects p
		LEFT JOIN tasks t ON t.project_id = p.id
		WHERE p.owner_id = $1 OR t.assignee_id = $1
		ORDER BY p.created_at DESC
		LIMIT $2 OFFSET $3`

	rows, err := r.db.Query(ctx, query, userID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var projects []model.Project
	for rows.Next() {
		var p model.Project
		if err := rows.Scan(&p.ID, &p.Name, &p.Description, &p.OwnerID, &p.CreatedAt); err != nil {
			return nil, 0, err
		}
		projects = append(projects, p)
	}

	totalPages := int(math.Ceil(float64(total) / float64(limit)))
	return projects, totalPages, nil
}

func (r *ProjectRepo) Update(ctx context.Context, id string, req model.UpdateProjectRequest) (*model.Project, error) {
	p := &model.Project{}
	query := `
		UPDATE projects SET
			name = COALESCE($1, name),
			description = COALESCE($2, description)
		WHERE id = $3
		RETURNING id, name, description, owner_id, created_at`
	err := r.db.QueryRow(ctx, query, req.Name, req.Description, id).
		Scan(&p.ID, &p.Name, &p.Description, &p.OwnerID, &p.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("update project: %w", err)
	}
	return p, nil
}

func (r *ProjectRepo) Delete(ctx context.Context, id string) error {
	cmd, err := r.db.Exec(ctx, `DELETE FROM projects WHERE id = $1`, id)
	if err != nil {
		return err
	}
	if cmd.RowsAffected() == 0 {
		return fmt.Errorf("project not found")
	}
	return nil
}

func (r *ProjectRepo) GetStats(ctx context.Context, projectID string) (*model.ProjectStats, error) {
	stats := &model.ProjectStats{
		StatusCounts:   make(map[string]int),
		AssigneeCounts: make(map[string]model.AssigneeDetail),
	}

	// Status counts
	statusQuery := `SELECT status::text, COUNT(*) FROM tasks WHERE project_id = $1 GROUP BY status`
	rows, err := r.db.Query(ctx, statusQuery, projectID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var status string
		var count int
		if err := rows.Scan(&status, &count); err != nil {
			return nil, err
		}
		stats.StatusCounts[status] = count
		stats.TotalTasks += count
	}

	// Assignee counts
	assigneeQuery := `
		SELECT COALESCE(u.id::text, 'unassigned'), COALESCE(u.name, 'Unassigned'), COUNT(*)
		FROM tasks t
		LEFT JOIN users u ON u.id = t.assignee_id
		WHERE t.project_id = $1
		GROUP BY u.id, u.name`
	rows2, err := r.db.Query(ctx, assigneeQuery, projectID)
	if err != nil {
		return nil, err
	}
	defer rows2.Close()

	for rows2.Next() {
		var id, name string
		var count int
		if err := rows2.Scan(&id, &name, &count); err != nil {
			return nil, err
		}
		stats.AssigneeCounts[id] = model.AssigneeDetail{Name: name, Count: count}
	}

	return stats, nil
}
