-- Script de correction sécurisé avec vérifications d'existence

-- Correction 1: Rendre program_id optionnel dans la table workouts
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'workouts' 
        AND column_name = 'program_id' 
        AND is_nullable = 'NO'
    ) THEN
        ALTER TABLE workouts ALTER COLUMN program_id DROP NOT NULL;
        RAISE NOTICE 'Column program_id is now nullable in workouts table';
    ELSE
        RAISE NOTICE 'Column program_id is already nullable';
    END IF;
END $$;

-- Correction 2: Ajouter les colonnes manquantes dans la table programs
DO $$
BEGIN
    -- Ajouter sessions_per_week si elle n'existe pas
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'programs' 
        AND column_name = 'sessions_per_week'
    ) THEN
        ALTER TABLE programs ADD COLUMN sessions_per_week INTEGER DEFAULT 3;
        RAISE NOTICE 'Column sessions_per_week added to programs table';
    END IF;
    
    -- Ajouter goal si elle n'existe pas
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'programs' 
        AND column_name = 'goal'
    ) THEN
        ALTER TABLE programs ADD COLUMN goal TEXT;
        RAISE NOTICE 'Column goal added to programs table';
    END IF;
END $$;

-- Correction 3: Créer la fonction RPC pour la progression des exercices
DO $$
BEGIN
    -- Supprimer la fonction si elle existe déjà
    DROP FUNCTION IF EXISTS get_exercise_progression(UUID, UUID, INTEGER);
    
    -- Créer la fonction
    CREATE FUNCTION get_exercise_progression(
        p_user_id UUID,
        p_exercise_id UUID,
        p_limit INTEGER DEFAULT 10
    )
    RETURNS TABLE (
        date DATE,
        max_weight DECIMAL,
        avg_reps NUMERIC,
        total_volume DECIMAL
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            DATE(ws.started_at) as date,
            MAX(es.weight_used) as max_weight,
            AVG(es.reps_completed)::NUMERIC as avg_reps,
            SUM(es.weight_used * es.reps_completed) as total_volume
        FROM exercise_sets es
        JOIN workout_sessions ws ON es.session_id = ws.id
        WHERE ws.user_id = p_user_id 
        AND es.exercise_id = p_exercise_id
        AND es.completed = true
        GROUP BY DATE(ws.started_at)
        ORDER BY DATE(ws.started_at) DESC
        LIMIT p_limit;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    RAISE NOTICE 'Function get_exercise_progression created/updated';
END $$;

-- Correction 4: Créer la fonction de recherche d'exercices
DO $$
BEGIN
    -- Supprimer la fonction si elle existe déjà
    DROP FUNCTION IF EXISTS search_exercises(TEXT, UUID);
    
    -- Créer la fonction
    CREATE FUNCTION search_exercises(
        search_term TEXT,
        user_id UUID
    )
    RETURNS SETOF exercises AS $func$
    BEGIN
        RETURN QUERY
        SELECT * FROM exercises
        WHERE (
            name ILIKE '%' || search_term || '%' 
            OR description ILIKE '%' || search_term || '%'
        )
        AND (
            is_custom = false 
            OR (is_custom = true AND created_by = user_id)
        )
        ORDER BY name;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    RAISE NOTICE 'Function search_exercises created/updated';
END $$;

-- Correction 5: Créer ou remplacer la vue pour les séances
CREATE OR REPLACE VIEW workout_details AS
SELECT 
    w.*,
    p.name as program_name,
    COUNT(DISTINCT we.id) as exercise_count
FROM workouts w
LEFT JOIN programs p ON w.program_id = p.id
LEFT JOIN workout_exercises we ON w.id = we.workout_id
GROUP BY w.id, p.name;

-- Correction 6: Permettre l'accès à la vue
ALTER VIEW workout_details SET (security_invoker = true);

-- Correction 7: Ajouter les politiques RLS si elles n'existent pas
DO $$
BEGIN
    -- Vérifier si la politique existe avant de la créer
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'programs' 
        AND policyname = 'Users can view template programs'
    ) THEN
        CREATE POLICY "Users can view template programs" ON programs
            FOR SELECT USING (is_template = true);
        RAISE NOTICE 'Policy "Users can view template programs" created';
    ELSE
        RAISE NOTICE 'Policy "Users can view template programs" already exists';
    END IF;
END $$;

-- Correction 8: Créer les index s'ils n'existent pas
CREATE INDEX IF NOT EXISTS idx_workout_sessions_workout_id ON workout_sessions(workout_id);
CREATE INDEX IF NOT EXISTS idx_exercise_sets_exercise_id ON exercise_sets(exercise_id);
CREATE INDEX IF NOT EXISTS idx_workouts_user_id ON workouts(user_id);

-- Correction 9: Créer la fonction pour les statistiques
DO $$
BEGIN
    -- Supprimer la fonction si elle existe déjà
    DROP FUNCTION IF EXISTS get_session_stats(UUID);
    
    -- Créer la fonction
    CREATE FUNCTION get_session_stats(p_session_id UUID)
    RETURNS TABLE (
        total_exercises INTEGER,
        total_sets INTEGER,
        total_volume DECIMAL
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            COUNT(DISTINCT es.exercise_id)::INTEGER as total_exercises,
            COUNT(es.id)::INTEGER as total_sets,
            COALESCE(SUM(es.weight_used * es.reps_completed), 0) as total_volume
        FROM exercise_sets es
        WHERE es.session_id = p_session_id
        AND es.completed = true;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    RAISE NOTICE 'Function get_session_stats created/updated';
END $$;

-- Afficher un résumé des modifications
DO $$
BEGIN
    RAISE NOTICE '=== Script de correction terminé ===';
    RAISE NOTICE 'Vérifiez les messages ci-dessus pour voir ce qui a été modifié.';
    
    -- Vérifier l'état de program_id
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'workouts' 
        AND column_name = 'program_id' 
        AND is_nullable = 'YES'
    ) THEN
        RAISE NOTICE '✓ program_id est maintenant optionnel dans workouts';
    ELSE
        RAISE NOTICE '✗ program_id est toujours obligatoire dans workouts';
    END IF;
    
    -- Vérifier l'existence des colonnes dans programs
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'programs' 
        AND column_name IN ('sessions_per_week', 'goal')
    ) THEN
        RAISE NOTICE '✓ Les colonnes sessions_per_week et/ou goal existent dans programs';
    END IF;
    
    -- Vérifier l'existence des fonctions
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname IN ('get_exercise_progression', 'search_exercises', 'get_session_stats')
    ) THEN
        RAISE NOTICE '✓ Les fonctions RPC sont créées';
    END IF;
END $$;
