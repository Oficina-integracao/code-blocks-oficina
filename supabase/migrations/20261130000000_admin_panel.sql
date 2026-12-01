-- ==============================================================================
-- Painel administrativo: correcao de RLS em profiles e autorizacao de alunos
-- ==============================================================================

-- 1. Verificacao de administrador fora do RLS (evita recursao nas politicas)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'ADMIN'
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 2. Somente administradores alteram papel e e-mail.
-- auth.uid() nulo indica contexto de servidor (seed, SQL Editor, service_role).
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.email IS DISTINCT FROM OLD.email)
        AND auth.uid() IS NOT NULL
        AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Only administrators can change role or email'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_protect_profile_fields ON public.profiles;
CREATE TRIGGER trigger_protect_profile_fields
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

-- 3. Lista de alunos autorizados pelo professor
CREATE TABLE IF NOT EXISTS public.authorized_students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE CHECK (email = lower(trim(email))),
    full_name VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.authorized_students ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.authorized_students FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.authorized_students TO authenticated;

CREATE POLICY "Admins can manage authorized students"
    ON public.authorized_students FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Usada no login (T029) para o usuario verificar a propria autorizacao
CREATE POLICY "Users can view their own authorization"
    ON public.authorized_students FOR SELECT
    TO authenticated
    USING (email = lower(auth.jwt() ->> 'email'));

-- 4. Contagem de projetos por aluno, sem expor o conteudo ao administrador
CREATE OR REPLACE FUNCTION public.student_project_counts()
RETURNS TABLE (owner_id UUID, projects_count BIGINT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT p.owner_id, COUNT(*)
    FROM public.projects AS p
    WHERE public.is_admin()
    GROUP BY p.owner_id;
$$;

REVOKE ALL ON FUNCTION public.student_project_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.student_project_counts() TO authenticated;
