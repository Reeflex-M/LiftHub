-- Script de débogage pour identifier les problèmes de requêtes

-- 1. Tester la récupération simple des séances
SELECT '=== TEST 1: Récupération simple des workouts ===' as test;
SELECT 
    w.id,
    w.name,
    w.user_id,
    w.program_id,
    COUNT(we.id) as exercise_count
FROM workouts w
LEFT JOIN workout_exercises we ON w.id = we.workout_id
WHERE w.user_id = auth.uid()
GROUP BY w.id
LIMIT 5;

-- 2. Tester la récupération avec les exercices
SELECT '=== TEST 2: Workouts avec exercices ===' as test;
SELECT 
    w.id,
    w.name,
    json_agg(
        json_build_object(
            'id', we.id,
            'exercise_id', we.exercise_id,
            'order_index', we.order_index,
            'target_sets', we.target_sets,
            'exercise_name', e.name
        ) ORDER BY we.order_index
    ) as exercises
FROM workouts w
LEFT JOIN workout_exercises we ON w.id = we.workout_id
LEFT JOIN exercises e ON we.exercise_id = e.id
WHERE w.user_id = auth.uid()
GROUP BY w.id
LIMIT 5;

-- 3. Tester la requête problématique (ordre avec jointure)
SELECT '=== TEST 3: Requête problématique originale ===' as test;
-- Cette requête devrait échouer avec l'erreur mentionnée
/*
SELECT 
    es.*,
    ws.user_id,
    ws.started_at
FROM exercise_sets es
INNER JOIN workout_sessions ws ON es.session_id = ws.id
WHERE es.exercise_id = '00000000-0000-0000-0000-000000000000'
AND ws.user_id = auth.uid()
AND es.completed = true
ORDER BY ws.started_at DESC
LIMIT 10;
*/

-- 4. Solution alternative pour récupérer les dernières performances
SELECT '=== TEST 4: Solution alternative pour les performances ===' as test;
WITH user_sessions AS (
    SELECT id, started_at
    FROM workout_sessions
    WHERE user_id = auth.uid()
    ORDER BY started_at DESC
    LIMIT 50
)
SELECT 
    es.*,
    us.started_at
FROM exercise_sets es
INNER JOIN user_sessions us ON es.session_id = us.id
WHERE es.completed = true
ORDER BY us.started_at DESC
LIMIT 10;

-- 5. Vérifier qu'un workout spécifique existe et a des exercices
SELECT '=== TEST 5: Vérifier un workout spécifique ===' as test;
DO $$
DECLARE
    workout_id UUID;
    exercise_count INTEGER;
BEGIN
    -- Récupérer le premier workout de l'utilisateur
    SELECT w.id INTO workout_id
    FROM workouts w
    WHERE w.user_id = auth.uid()
    LIMIT 1;
    
    IF workout_id IS NOT NULL THEN
        -- Compter les exercices
        SELECT COUNT(*) INTO exercise_count
        FROM workout_exercises
        WHERE workout_id = workout_id;
        
        RAISE NOTICE 'Workout ID: %', workout_id;
        RAISE NOTICE 'Nombre d''exercices: %', exercise_count;
        
        -- Afficher les détails
        PERFORM id, name FROM workouts WHERE id = workout_id;
    ELSE
        RAISE NOTICE 'Aucun workout trouvé pour cet utilisateur';
    END IF;
END $$;

-- 6. Test de création d'une session
SELECT '=== TEST 6: Test création de session ===' as test;
DO $$
DECLARE
    test_workout_id UUID;
    test_session_id UUID;
BEGIN
    -- Récupérer un workout pour test
    SELECT id INTO test_workout_id
    FROM workouts
    WHERE user_id = auth.uid()
    LIMIT 1;
    
    IF test_workout_id IS NOT NULL THEN
        -- Essayer de créer une session
        INSERT INTO workout_sessions (workout_id, user_id, started_at)
        VALUES (test_workout_id, auth.uid(), NOW())
        RETURNING id INTO test_session_id;
        
        RAISE NOTICE '✓ Session créée avec succès: %', test_session_id;
        
        -- Nettoyer
        DELETE FROM workout_sessions WHERE id = test_session_id;
    ELSE
        RAISE NOTICE '✗ Aucun workout disponible pour créer une session';
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '✗ Erreur lors de la création de session: %', SQLERRM;
END $$;

-- 7. Résumé des problèmes potentiels
SELECT '=== RESUME DES PROBLEMES POTENTIELS ===' as test;
DO $$
DECLARE
    workouts_count INTEGER;
    exercises_count INTEGER;
    sessions_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO workouts_count FROM workouts WHERE user_id = auth.uid();
    SELECT COUNT(*) INTO exercises_count FROM exercises;
    SELECT COUNT(*) INTO sessions_count FROM workout_sessions WHERE user_id = auth.uid();
    
    RAISE NOTICE '';
    RAISE NOTICE '========== STATISTIQUES ==========';
    RAISE NOTICE 'Workouts de l''utilisateur: %', workouts_count;
    RAISE NOTICE 'Exercices disponibles: %', exercises_count;
    RAISE NOTICE 'Sessions existantes: %', sessions_count;
    
    IF workouts_count = 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE '⚠️  PROBLEME: Aucun workout trouvé';
        RAISE NOTICE 'Solution: Créez d''abord une séance';
    END IF;
    
    IF exercises_count = 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE '⚠️  PROBLEME: Aucune exercice en base';
        RAISE NOTICE 'Solution: Exécutez seed-exercises.sql';
    END IF;
    
    -- Vérifier si les workouts ont des exercices
    IF workouts_count > 0 THEN
        PERFORM 1
        FROM workouts w
        LEFT JOIN workout_exercises we ON w.id = we.workout_id
        WHERE w.user_id = auth.uid()
        AND we.id IS NULL
        LIMIT 1;
        
        IF FOUND THEN
            RAISE NOTICE '';
            RAISE NOTICE '⚠️  PROBLEME: Certains workouts n''ont pas d''exercices';
            RAISE NOTICE 'Solution: Ajoutez des exercices aux séances vides';
        END IF;
    END IF;
    
    RAISE NOTICE '==================================';
END $$;
