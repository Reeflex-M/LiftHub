# Configuration Supabase pour Workout Tracker

## 🚀 Étapes de configuration

### 1. Créer un compte et un projet Supabase

1. Allez sur [supabase.com](https://supabase.com)
2. Créez un compte gratuit
3. Créez un nouveau projet avec un nom de votre choix
4. Notez le mot de passe de la base de données (vous en aurez besoin)

### 2. Récupérer vos clés d'API

Une fois le projet créé :
1. Allez dans **Settings > API**
2. Copiez :
   - **Project URL** (anon public)
   - **anon public key**

### 3. Configurer l'application

1. Ouvrez le fichier `src/services/supabase.ts`
2. Remplacez les valeurs placeholder :

```typescript
const SUPABASE_URL = 'https://votrprojet.supabase.co';
const SUPABASE_ANON_KEY = 'votre-anon-key-ici';
```

### 4. Initialiser la base de données

1. Dans Supabase, allez dans **SQL Editor**
2. Créez une nouvelle query
3. Copiez et exécutez le contenu du fichier `supabase/schema.sql`
4. Une fois terminé, créez une autre query
5. Copiez et exécutez le contenu du fichier `supabase/seed-exercises.sql`

### 5. Vérifier la configuration

1. Allez dans **Table Editor**
2. Vérifiez que les tables suivantes ont été créées :
   - users
   - exercises (avec ~50 exercices)
   - programs
   - workouts
   - workout_exercises
   - workout_sessions
   - exercise_sets
   - user_stats

### 6. Activer l'authentification par email

1. Allez dans **Authentication > Settings**
2. Assurez-vous que **Enable Email Confirmations** est activé (ou désactivé pour les tests)
3. Configurez les emails si nécessaire

## 🔐 Sécurité

Les politiques RLS (Row Level Security) sont automatiquement configurées par le script SQL pour garantir que :
- Chaque utilisateur ne peut voir que ses propres données
- Les exercices publics sont visibles par tous
- Les exercices personnalisés ne sont visibles que par leur créateur

## ⚠️ Important

- **Ne jamais** exposer votre `service_role key` dans l'application
- Utilisez uniquement la `anon public key` côté client
- En production, configurez des variables d'environnement pour les clés

## 📝 Variables d'environnement (optionnel)

Créez un fichier `.env` à la racine :

```
EXPO_PUBLIC_SUPABASE_URL=https://votrprojet.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=votre-anon-key-ici
```

Puis modifiez `src/services/supabase.ts` :

```typescript
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;
```

## 🧪 Tester la configuration

1. Lancez l'application : `npm start`
2. Essayez de créer un compte
3. Si tout fonctionne, vous devriez pouvoir :
   - Créer un compte
   - Vous connecter
   - Voir le dashboard
   - Accéder aux exercices

## 🆘 Dépannage

### Erreur de connexion
- Vérifiez que les clés sont correctes
- Assurez-vous que le projet Supabase est actif

### Tables non trouvées
- Réexécutez le script SQL
- Vérifiez qu'il n'y a pas d'erreurs dans la console SQL

### Problèmes d'authentification
- Vérifiez les paramètres d'authentification dans Supabase
- Désactivez temporairement la confirmation par email pour les tests

## 📊 Données de test

Le script `seed-exercises.sql` ajoute automatiquement :
- ~50 exercices de base couvrant tous les groupes musculaires
- Exercices de type : Force, Cardio, Flexibilité
- Descriptions et instructions détaillées

Vous pouvez maintenant commencer à utiliser l'application !
