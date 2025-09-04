# 🔧 Correction des problèmes de base de données

## Problèmes identifiés et solutions

### 1. 🔴 Impossible de créer des séances sans programme
**Problème** : La colonne `program_id` dans la table `workouts` est NOT NULL
**Solution** : Rendre cette colonne optionnelle

### 2. 🔴 Colonnes manquantes dans la table programs
**Problème** : Les colonnes `sessions_per_week` et `goal` n'existent pas
**Solution** : Ajouter ces colonnes

### 3. 🔴 Fonctions SQL manquantes
**Problème** : Les fonctions `get_exercise_progression` et `search_exercises` n'existent pas
**Solution** : Créer ces fonctions

## Instructions pour appliquer les corrections

### Étape 1 : Accéder à Supabase
1. Connectez-vous à votre dashboard Supabase
2. Allez dans l'onglet "SQL Editor"

### Étape 2 : Exécuter le script de correction
Copiez et exécutez le contenu du fichier `supabase/fix-schema.sql` dans l'éditeur SQL

### Étape 3 : Vérifier les exercices prédéfinis
Si les exercices n'ont pas été insérés, exécutez aussi `supabase/seed-exercises.sql`

### Étape 4 : Vérifier les permissions
Assurez-vous que RLS (Row Level Security) est activé sur toutes les tables

## Test rapide
Après avoir appliqué les corrections :

1. **Créer une séance** : Devrait maintenant fonctionner sans programme
2. **Créer un programme** : Devrait fonctionner correctement
3. **Consulter l'historique** : Les statistiques devraient s'afficher

## Commandes utiles pour débugger

```sql
-- Vérifier la structure de la table workouts
\d workouts

-- Vérifier si program_id est nullable
SELECT column_name, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'workouts' 
AND column_name = 'program_id';

-- Vérifier les fonctions existantes
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public';

-- Tester la création d'une séance
INSERT INTO workouts (user_id, name, description) 
VALUES (auth.uid(), 'Test Séance', 'Test sans programme');
```

## Points d'attention
- Les modifications de schéma peuvent prendre quelques secondes pour se propager
- Si vous obtenez des erreurs de permissions, vérifiez les politiques RLS
- En cas d'erreur "column already exists", ignorez et continuez
