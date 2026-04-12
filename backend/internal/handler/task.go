package handler

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/taskflow/backend/internal/middleware"
	"github.com/taskflow/backend/internal/model"
	"github.com/taskflow/backend/internal/repository"
)

type TaskHandler struct {
	taskRepo    *repository.TaskRepo
	projectRepo *repository.ProjectRepo
}

func NewTaskHandler(taskRepo *repository.TaskRepo, projectRepo *repository.ProjectRepo) *TaskHandler {
	return &TaskHandler{taskRepo: taskRepo, projectRepo: projectRepo}
}

func (h *TaskHandler) List(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "id")
	status := r.URL.Query().Get("status")
	assignee := r.URL.Query().Get("assignee")
	page, limit := parseTaskPagination(r)

	// Validate status if provided
	if status != "" && !isValidStatus(status) {
		writeJSON(w, http.StatusBadRequest, model.ErrorResponse{
			Error:  "validation failed",
			Fields: map[string]string{"status": "must be one of: todo, in_progress, done"},
		})
		return
	}

	// Verify project exists
	if _, err := h.projectRepo.GetByID(r.Context(), projectID); err != nil {
		writeJSON(w, http.StatusNotFound, model.ErrorResponse{Error: "not found"})
		return
	}

	tasks, totalPages, err := h.taskRepo.ListByProject(r.Context(), projectID, status, assignee, page, limit)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, model.ErrorResponse{Error: "failed to list tasks"})
		return
	}

	if tasks == nil {
		tasks = []model.Task{}
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"tasks":       tasks,
		"page":        page,
		"limit":       limit,
		"total_pages": totalPages,
	})
}

func (h *TaskHandler) Create(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "id")
	userID := middleware.GetUserID(r.Context())

	// Verify project exists
	if _, err := h.projectRepo.GetByID(r.Context(), projectID); err != nil {
		writeJSON(w, http.StatusNotFound, model.ErrorResponse{Error: "not found"})
		return
	}

	var req model.CreateTaskRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, model.ErrorResponse{Error: "invalid request body"})
		return
	}

	fields := make(map[string]string)
	if strings.TrimSpace(req.Title) == "" {
		fields["title"] = "is required"
	}
	if req.Priority != nil && !isValidPriority(*req.Priority) {
		fields["priority"] = "must be one of: low, medium, high"
	}
	if len(fields) > 0 {
		writeJSON(w, http.StatusBadRequest, model.ErrorResponse{Error: "validation failed", Fields: fields})
		return
	}

	priority := ""
	if req.Priority != nil {
		priority = *req.Priority
	}

	task := &model.Task{
		Title:       strings.TrimSpace(req.Title),
		Description: req.Description,
		Priority:    priority,
		ProjectID:   projectID,
		AssigneeID:  req.AssigneeID,
		DueDate:     req.DueDate,
		CreatedBy:   userID,
	}

	if err := h.taskRepo.Create(r.Context(), task); err != nil {
		writeJSON(w, http.StatusInternalServerError, model.ErrorResponse{Error: "failed to create task"})
		return
	}

	writeJSON(w, http.StatusCreated, task)
}

func (h *TaskHandler) Update(w http.ResponseWriter, r *http.Request) {
	taskID := chi.URLParam(r, "id")

	// Verify task exists
	if _, err := h.taskRepo.GetByID(r.Context(), taskID); err != nil {
		writeJSON(w, http.StatusNotFound, model.ErrorResponse{Error: "not found"})
		return
	}

	var req model.UpdateTaskRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, model.ErrorResponse{Error: "invalid request body"})
		return
	}

	fields := make(map[string]string)
	if req.Status != nil && !isValidStatus(*req.Status) {
		fields["status"] = "must be one of: todo, in_progress, done"
	}
	if req.Priority != nil && !isValidPriority(*req.Priority) {
		fields["priority"] = "must be one of: low, medium, high"
	}
	if len(fields) > 0 {
		writeJSON(w, http.StatusBadRequest, model.ErrorResponse{Error: "validation failed", Fields: fields})
		return
	}

	updated, err := h.taskRepo.Update(r.Context(), taskID, req)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, model.ErrorResponse{Error: "failed to update task"})
		return
	}

	writeJSON(w, http.StatusOK, updated)
}

func (h *TaskHandler) Delete(w http.ResponseWriter, r *http.Request) {
	taskID := chi.URLParam(r, "id")
	userID := middleware.GetUserID(r.Context())

	task, err := h.taskRepo.GetByID(r.Context(), taskID)
	if err != nil {
		writeJSON(w, http.StatusNotFound, model.ErrorResponse{Error: "not found"})
		return
	}

	// Check: must be task creator or project owner
	project, err := h.projectRepo.GetByID(r.Context(), task.ProjectID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, model.ErrorResponse{Error: "internal error"})
		return
	}

	if task.CreatedBy != userID && project.OwnerID != userID {
		writeJSON(w, http.StatusForbidden, model.ErrorResponse{Error: "forbidden"})
		return
	}

	if err := h.taskRepo.Delete(r.Context(), taskID); err != nil {
		writeJSON(w, http.StatusInternalServerError, model.ErrorResponse{Error: "failed to delete task"})
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func isValidStatus(s string) bool {
	return s == "todo" || s == "in_progress" || s == "done"
}

func isValidPriority(s string) bool {
	return s == "low" || s == "medium" || s == "high"
}

func parseTaskPagination(r *http.Request) (int, int) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 20
	}
	return page, limit
}
