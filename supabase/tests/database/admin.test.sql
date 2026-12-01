BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET search_path TO public, extensions;
SELECT plan(13);

INSERT INTO auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
VALUES
    ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222',
     'authenticated', 'authenticated', 'prof.teste@example.invalid', '{}'::jsonb),
    ('00000000-0000-0000-0000-000000000000', '33333333-3333-4333-8333-333333333333',
     'authenticated', 'authenticated', 'aluno.teste@example.invalid', '{}'::jsonb);

UPDATE public.profiles SET role = 'ADMIN' WHERE id = '22222222-2222-4222-8222-222222222222';
INSERT INTO public.projects (owner_id, title)
VALUES ('33333333-3333-4333-8333-333333333333', 'Projeto de teste');
INSERT INTO public.authorized_students (email)
VALUES ('aluno.teste@example.invalid'), ('outro.teste@example.invalid');

-- Aluno
SELECT set_config('request.jwt.claims',
    '{"sub":"33333333-3333-4333-8333-333333333333","email":"aluno.teste@example.invalid","role":"authenticated"}',
    true);
SET LOCAL ROLE authenticated;

SELECT is((SELECT COUNT(*) FROM public.profiles), 1::bigint,
    'aluno consulta profiles sem recursao e ve apenas o proprio');
SELECT throws_ok(
    $$UPDATE public.profiles SET role = 'ADMIN' WHERE id = auth.uid()$$,
    '42501', NULL, 'aluno nao promove o proprio papel');
SELECT throws_ok(
    $$UPDATE public.profiles SET email = 'prof.teste@example.invalid' WHERE id = auth.uid()$$,
    '42501', NULL, 'aluno nao altera o proprio e-mail');
SELECT lives_ok(
    $$UPDATE public.profiles SET full_name = 'Nome Novo' WHERE id = auth.uid()$$,
    'aluno altera o proprio nome');
SELECT is((SELECT COUNT(*) FROM public.authorized_students), 1::bigint,
    'aluno ve somente a propria autorizacao');
SELECT throws_ok(
    $$INSERT INTO public.authorized_students (email) VALUES ('x@example.invalid')$$,
    '42501', NULL, 'aluno nao autoriza e-mails');
SELECT is_empty(
    $$DELETE FROM public.authorized_students RETURNING id$$,
    'aluno nao remove autorizacoes');
SELECT is_empty(
    $$SELECT * FROM public.student_project_counts()$$,
    'aluno nao recebe contagem de projetos');

-- Administrador
RESET ROLE;
SELECT set_config('request.jwt.claims',
    '{"sub":"22222222-2222-4222-8222-222222222222","email":"prof.teste@example.invalid","role":"authenticated"}',
    true);
SET LOCAL ROLE authenticated;

SELECT ok((SELECT COUNT(*) FROM public.profiles) >= 2, 'admin ve todos os perfis');
SELECT lives_ok(
    $$INSERT INTO public.authorized_students (email) VALUES ('novo.teste@example.invalid')$$,
    'admin autoriza e-mails');
SELECT results_eq(
    $$SELECT projects_count FROM public.student_project_counts()
      WHERE owner_id = '33333333-3333-4333-8333-333333333333'$$,
    $$VALUES (1::bigint)$$, 'admin recebe a contagem de projetos');
SELECT is((SELECT COUNT(*) FROM public.projects), 0::bigint,
    'admin nao le o conteudo dos projetos dos alunos');
SELECT lives_ok(
    $$UPDATE public.profiles SET role = 'ADMIN'
      WHERE id = '33333333-3333-4333-8333-333333333333'$$,
    'admin altera o papel de outro usuario');

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;
