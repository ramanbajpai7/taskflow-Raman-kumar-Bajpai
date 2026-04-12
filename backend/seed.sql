-- Seed data for TaskFlow
-- User: test@example.com / password123
-- Password hash generated with bcrypt cost 12

INSERT INTO users (id, name, email, password) VALUES
    ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Test User', 'test@example.com',
     '$2a$12$LJ3m4ys3Lk0TSwHgFJP8lu0P0G/7SV4RZQv.3YNjTDCnMx/Rj6L.m')
ON CONFLICT (email) DO NOTHING;

INSERT INTO projects (id, name, description, owner_id) VALUES
    ('b2c3d4e5-f6a7-8901-bcde-f12345678901', 'Website Redesign', 'Complete redesign of the company website for Q2 launch',
     'a1b2c3d4-e5f6-7890-abcd-ef1234567890')
ON CONFLICT DO NOTHING;

INSERT INTO tasks (id, title, description, status, priority, project_id, assignee_id, due_date, created_by) VALUES
    ('c3d4e5f6-a7b8-9012-cdef-123456789012', 'Design homepage mockup',
     'Create wireframes and high-fidelity mockups for the new homepage',
     'done', 'high',
     'b2c3d4e5-f6a7-8901-bcde-f12345678901', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
     '2026-04-15', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

    ('d4e5f6a7-b8c9-0123-defa-234567890123', 'Implement responsive navigation',
     'Build mobile-first responsive navigation component with hamburger menu',
     'in_progress', 'medium',
     'b2c3d4e5-f6a7-8901-bcde-f12345678901', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
     '2026-04-20', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),

    ('e5f6a7b8-c9d0-1234-efab-345678901234', 'Set up CI/CD pipeline',
     'Configure GitHub Actions for automated testing and deployment to staging',
     'todo', 'low',
     'b2c3d4e5-f6a7-8901-bcde-f12345678901', NULL,
     '2026-04-30', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890')
ON CONFLICT DO NOTHING;
