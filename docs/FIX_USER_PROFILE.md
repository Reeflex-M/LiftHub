# Résolution du problème "Error fetching profile"

## Problème
L'erreur `PGRST116: Cannot coerce the result to a single JSON object` apparaît car l'utilisateur créé dans Supabase Authentication n'a pas d'entrée correspondante dans la table `users`.

## Solution immédiate

### Étape 1 : Récupérer l'ID de votre utilisateur
1. Connectez-vous à votre dashboard Supabase
2. Allez dans **Authentication** → **Users**
3. Trouvez votre utilisateur et copiez son **User UID**

### Étape 2 : Ajouter l'utilisateur dans la table users
1. Allez dans **SQL Editor** dans Supabase
2. Exécutez ce SQL en remplaçant les valeurs :

```sql
INSERT INTO public.users (
    id, 
    email, 
    first_name, 
    last_name,
    experience_level
)
VALUES (
    'VOTRE_USER_UID_ICI', -- L'ID copié depuis Authentication
    'votre.email@example.com', -- Votre email
    'Votre Prénom', 
    'Votre Nom',
    'beginner'
)
ON CONFLICT (id) DO NOTHING;
```

## Solution permanente (pour les futurs utilisateurs)

### Créer un trigger automatique
Exécutez le script `supabase/create_user_profile_trigger.sql` dans votre SQL Editor Supabase. Ce trigger créera automatiquement un profil utilisateur lors de chaque nouvelle inscription.

## Vérification
Après avoir ajouté votre utilisateur, relancez l'application :
```bash
npm run start:tunnel
```

L'erreur devrait disparaître et vous devriez pouvoir vous connecter normalement.

## Notes importantes
- La table `auth.users` est gérée par Supabase pour l'authentification
- La table `public.users` est votre table personnalisée pour les données de profil
- Les deux doivent être synchronisées pour que l'application fonctionne correctement
