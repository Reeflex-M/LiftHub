# Workout Tracker - Application de Musculation React Native

Une application mobile complète pour créer, planifier et suivre vos entraînements de musculation, développée avec React Native et Supabase.

## 📱 Fonctionnalités principales

- **Authentification complète** : Inscription, connexion, gestion du profil
- **Base de données d'exercices** : Plus de 50 exercices prédéfinis avec instructions détaillées
- **Création de programmes** : Personnalisez vos programmes d'entraînement
- **Suivi des performances** : Enregistrez vos séries, répétitions et charges
- **Statistiques et progression** : Visualisez votre évolution avec des graphiques
- **Mode hors-ligne** : Consultation de vos données même sans connexion

## 🚀 Installation

### Prérequis

- Node.js (version 14 ou supérieure)
- npm ou yarn
- Expo CLI (`npm install -g expo-cli`)
- Un compte Supabase (gratuit sur [supabase.com](https://supabase.com))

### Étapes d'installation

1. **Clonez le repository**
```bash
git clone [URL_DU_REPO]
cd workout-tracker
```

2. **Installez les dépendances**
```bash
npm install
```

3. **Configuration Supabase**

   a. Créez un nouveau projet sur [Supabase](https://supabase.com)
   
   b. Copiez vos clés d'API depuis les paramètres du projet
   
   c. Modifiez le fichier `src/services/supabase.ts` avec vos clés :
   ```typescript
   const SUPABASE_URL = 'YOUR_SUPABASE_URL';
   const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
   ```

4. **Initialisez la base de données**

   Dans l'éditeur SQL de Supabase, exécutez les scripts suivants dans l'ordre :
   - `supabase/schema.sql` : Crée toutes les tables et politiques RLS
   - `supabase/seed-exercises.sql` : Ajoute les exercices prédéfinis

5. **Démarrez l'application**
```bash
npm start
# ou
expo start
```

## 📊 Structure du projet

```
workout-tracker/
├── src/
│   ├── components/       # Composants réutilisables
│   ├── screens/         # Écrans de l'application
│   │   ├── auth/       # Écrans d'authentification
│   │   ├── DashboardScreen.tsx
│   │   ├── WorkoutsScreen.tsx
│   │   ├── ProgramsScreen.tsx
│   │   └── ProfileScreen.tsx
│   ├── navigation/      # Configuration de navigation
│   ├── services/        # Services (Supabase, API)
│   ├── contexts/        # Contextes React (Auth)
│   ├── types/          # Types TypeScript
│   ├── hooks/          # Hooks personnalisés
│   └── utils/          # Fonctions utilitaires
├── assets/             # Images, fonts, etc.
├── supabase/           # Scripts SQL
└── App.tsx            # Point d'entrée
```

## 🔑 Configuration Supabase

### Tables principales

- **users** : Profils utilisateurs
- **exercises** : Catalogue d'exercices
- **programs** : Programmes d'entraînement
- **workouts** : Séances d'entraînement
- **workout_sessions** : Sessions réalisées
- **exercise_sets** : Séries effectuées

### Sécurité RLS

Toutes les tables ont des politiques Row Level Security (RLS) activées pour garantir que chaque utilisateur ne peut accéder qu'à ses propres données.

## 🛠️ Technologies utilisées

- **React Native** avec Expo
- **TypeScript** pour le typage statique
- **Supabase** pour le backend (Auth + Database)
- **React Navigation** pour la navigation
- **React Hook Form** pour les formulaires
- **React Native Chart Kit** pour les graphiques
- **Date-fns** pour la gestion des dates

## 📱 Fonctionnement de l'application

### 1. Authentification
- L'utilisateur s'inscrit avec email/mot de passe et informations de profil
- Connexion sécurisée avec Supabase Auth
- Session persistante avec refresh automatique

### 2. Dashboard
- Vue d'ensemble des statistiques
- Sessions récentes
- Accès rapide aux entraînements

### 3. Gestion des exercices
- Parcourir le catalogue d'exercices
- Créer des exercices personnalisés
- Filtrer par groupe musculaire

### 4. Programmes et entraînements
- Créer des programmes multi-semaines
- Planifier des séances avec exercices
- Configurer séries, répétitions, temps de repos

### 5. Session d'entraînement
- Interface temps réel pour enregistrer les performances
- Timer pour les temps de repos
- Historique des dernières performances

## 🚧 Développement

### Commandes utiles

```bash
# Démarrer en mode développement
npm start

# Lancer sur iOS
npm run ios

# Lancer sur Android
npm run android

# Build de production
expo build:ios
expo build:android
```

### Variables d'environnement

Créez un fichier `.env` à la racine :
```
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 📝 TODO / Évolutions futures

- [ ] Mode hors-ligne complet avec synchronisation
- [ ] Intégration Apple Health / Google Fit
- [ ] Partage de programmes entre utilisateurs
- [ ] Vidéos d'exercices
- [ ] Notifications de rappel
- [ ] Version web companion
- [ ] Export des données (PDF, CSV)

## 🤝 Contribution

Les contributions sont les bienvenues ! Veuillez suivre ces étapes :

1. Fork le projet
2. Créez votre branche (`git checkout -b feature/AmazingFeature`)
3. Committez vos changements (`git commit -m 'Add AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une Pull Request

## 📄 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 📧 Contact

Pour toute question ou support, veuillez ouvrir une issue sur GitHub.

---

Développé avec ❤️ pour la communauté fitness
"# LiftHub" 
