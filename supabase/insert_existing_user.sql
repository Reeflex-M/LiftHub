-- Script pour ajouter l'utilisateur existant dans la table users
-- 
-- Instructions:
-- 1. Allez dans votre dashboard Supabase
-- 2. Allez dans Authentication -> Users
-- 3. Trouvez votre utilisateur et copiez son User UID
-- 4. Remplacez les valeurs ci-dessous avec vos informations
-- 5. Exécutez ce SQL dans Supabase SQL Editor

-- Exemple avec des valeurs à remplacer:
INSERT INTO public.users (
    id, 
    email, 
    first_name, 
    last_name,
    experience_level,
    created_at,
    updated_at
)
VALUES (
    'REMPLACEZ_PAR_VOTRE_USER_UID', -- Copiez l'ID depuis Authentication -> Users
    'votre.email@example.com', -- Votre email
    'Votre Prénom', 
    'Votre Nom',
    'beginner', -- ou 'intermediate' ou 'advanced'
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    updated_at = NOW();

-- Vérification que l'utilisateur a bien été ajouté
SELECT * FROM public.users WHERE email = 'votre.email@example.com';
