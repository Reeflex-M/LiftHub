-- Insertion des exercices de base prédéfinis

-- PECTORAUX
INSERT INTO exercises (name, description, instructions, muscle_groups, equipment, exercise_type, is_custom) VALUES
('Développé couché', 'Exercice de base pour les pectoraux', 'Allongé sur un banc, pieds au sol, saisir la barre avec une prise légèrement plus large que les épaules. Descendre la barre jusqu''à la poitrine puis pousser.', ARRAY['Pectoraux', 'Triceps', 'Deltoïdes'], ARRAY['Barre', 'Banc'], 'strength', false),
('Développé incliné', 'Développé couché sur banc incliné pour cibler le haut des pectoraux', 'Sur un banc incliné à 30-45°, effectuer un développé similaire au développé couché.', ARRAY['Pectoraux', 'Triceps', 'Deltoïdes'], ARRAY['Barre', 'Banc incliné'], 'strength', false),
('Développé décliné', 'Développé couché sur banc décliné pour cibler le bas des pectoraux', 'Sur un banc décliné, effectuer un développé en veillant à la sécurité.', ARRAY['Pectoraux', 'Triceps'], ARRAY['Barre', 'Banc décliné'], 'strength', false),
('Écarté couché', 'Isolation des pectoraux avec haltères', 'Allongé sur un banc, bras tendus, descendre les haltères en arc de cercle puis remonter.', ARRAY['Pectoraux'], ARRAY['Haltères', 'Banc'], 'strength', false),
('Pompes', 'Exercice au poids du corps pour les pectoraux', 'Position de planche, descendre en fléchissant les bras puis pousser pour remonter.', ARRAY['Pectoraux', 'Triceps', 'Deltoïdes'], ARRAY['Aucun'], 'strength', false),
('Dips', 'Exercice polyarticulaire pour pectoraux et triceps', 'Aux barres parallèles, descendre en contrôlant puis pousser pour remonter.', ARRAY['Pectoraux', 'Triceps'], ARRAY['Barres parallèles'], 'strength', false),

-- DOS
('Traction pronation', 'Exercice de base pour le dos', 'Suspendu à une barre, paumes vers l''avant, tirer le corps vers le haut.', ARRAY['Dos', 'Biceps'], ARRAY['Barre de traction'], 'strength', false),
('Traction supination', 'Tractions avec prise supination', 'Suspendu à une barre, paumes vers soi, tirer le corps vers le haut.', ARRAY['Dos', 'Biceps'], ARRAY['Barre de traction'], 'strength', false),
('Rowing barre', 'Tirage horizontal pour épaissir le dos', 'Penché en avant, tirer la barre vers le ventre en contractant les dorsaux.', ARRAY['Dos', 'Biceps'], ARRAY['Barre'], 'strength', false),
('Rowing haltère', 'Rowing unilatéral avec haltère', 'Un genou sur le banc, tirer l''haltère vers la hanche.', ARRAY['Dos', 'Biceps'], ARRAY['Haltère', 'Banc'], 'strength', false),
('Tirage poitrine', 'Tirage vertical à la poulie', 'Assis à la poulie haute, tirer la barre vers la poitrine.', ARRAY['Dos', 'Biceps'], ARRAY['Poulie haute'], 'strength', false),
('Tirage horizontal', 'Rowing assis à la poulie', 'Assis face à la poulie, tirer la poignée vers le ventre.', ARRAY['Dos', 'Biceps'], ARRAY['Poulie basse'], 'strength', false),
('Soulevé de terre', 'Exercice complet pour toute la chaîne postérieure', 'Saisir la barre au sol, se redresser en gardant le dos droit.', ARRAY['Dos', 'Jambes', 'Fessiers'], ARRAY['Barre'], 'strength', false),

-- ÉPAULES
('Développé militaire', 'Développé vertical pour les épaules', 'Debout ou assis, pousser la barre au-dessus de la tête.', ARRAY['Épaules', 'Triceps'], ARRAY['Barre'], 'strength', false),
('Développé haltères', 'Développé épaules avec haltères', 'Assis, pousser les haltères au-dessus de la tête.', ARRAY['Épaules', 'Triceps'], ARRAY['Haltères', 'Banc'], 'strength', false),
('Élévations latérales', 'Isolation des deltoïdes moyens', 'Debout, lever les haltères sur les côtés jusqu''à l''horizontale.', ARRAY['Épaules'], ARRAY['Haltères'], 'strength', false),
('Élévations frontales', 'Isolation des deltoïdes antérieurs', 'Lever les haltères devant soi jusqu''à hauteur des épaules.', ARRAY['Épaules'], ARRAY['Haltères'], 'strength', false),
('Oiseau', 'Isolation des deltoïdes postérieurs', 'Penché en avant, écarter les bras sur les côtés.', ARRAY['Épaules', 'Dos'], ARRAY['Haltères'], 'strength', false),
('Face pull', 'Exercice pour l''arrière des épaules', 'À la poulie, tirer la corde vers le visage.', ARRAY['Épaules', 'Dos'], ARRAY['Poulie', 'Corde'], 'strength', false),

-- BICEPS
('Curl barre', 'Exercice de base pour les biceps', 'Debout, fléchir les avant-bras en gardant les coudes fixes.', ARRAY['Biceps'], ARRAY['Barre'], 'strength', false),
('Curl haltères', 'Flexion des biceps avec haltères', 'Fléchir alternativement ou simultanément les avant-bras.', ARRAY['Biceps'], ARRAY['Haltères'], 'strength', false),
('Curl marteau', 'Curl avec prise neutre', 'Fléchir les avant-bras en gardant les paumes face à face.', ARRAY['Biceps', 'Avant-bras'], ARRAY['Haltères'], 'strength', false),
('Curl incliné', 'Curl sur banc incliné pour étirer les biceps', 'Allongé sur banc incliné, effectuer des curls.', ARRAY['Biceps'], ARRAY['Haltères', 'Banc incliné'], 'strength', false),
('Curl concentré', 'Isolation maximale du biceps', 'Assis, coude contre la cuisse, fléchir l''avant-bras.', ARRAY['Biceps'], ARRAY['Haltère'], 'strength', false),
('Curl pupitre', 'Curl avec support pour les bras', 'Bras posés sur le pupitre, fléchir les avant-bras.', ARRAY['Biceps'], ARRAY['Barre', 'Pupitre'], 'strength', false),

-- TRICEPS
('Barre au front', 'Extension des triceps allongé', 'Allongé, descendre la barre vers le front puis remonter.', ARRAY['Triceps'], ARRAY['Barre', 'Banc'], 'strength', false),
('Extension poulie haute', 'Extension triceps à la poulie', 'Debout face à la poulie, pousser la barre vers le bas.', ARRAY['Triceps'], ARRAY['Poulie haute'], 'strength', false),
('Dips triceps', 'Dips sur banc pour les triceps', 'Mains sur un banc derrière soi, descendre et remonter.', ARRAY['Triceps'], ARRAY['Banc'], 'strength', false),
('Extension nuque', 'Extension verticale pour triceps', 'Lever un haltère au-dessus de la tête puis le descendre derrière.', ARRAY['Triceps'], ARRAY['Haltère'], 'strength', false),
('Kickback', 'Extension arrière du triceps', 'Penché en avant, étendre l''avant-bras vers l''arrière.', ARRAY['Triceps'], ARRAY['Haltère'], 'strength', false),

-- JAMBES
('Squat', 'Exercice roi pour les jambes', 'Barre sur les trapèzes, descendre en fléchissant les genoux.', ARRAY['Quadriceps', 'Fessiers', 'Ischio-jambiers'], ARRAY['Barre', 'Rack'], 'strength', false),
('Presse à cuisses', 'Machine pour travailler les jambes', 'Assis sur la presse, pousser la charge avec les pieds.', ARRAY['Quadriceps', 'Fessiers'], ARRAY['Presse'], 'strength', false),
('Fentes', 'Exercice unilatéral pour les jambes', 'Faire un pas en avant et descendre le genou arrière.', ARRAY['Quadriceps', 'Fessiers'], ARRAY['Haltères'], 'strength', false),
('Leg extension', 'Isolation des quadriceps', 'Assis sur la machine, étendre les jambes.', ARRAY['Quadriceps'], ARRAY['Machine leg extension'], 'strength', false),
('Leg curl', 'Isolation des ischio-jambiers', 'Allongé ou assis, fléchir les jambes.', ARRAY['Ischio-jambiers'], ARRAY['Machine leg curl'], 'strength', false),
('Soulevé de terre jambes tendues', 'Exercice pour les ischio-jambiers', 'Jambes légèrement fléchies, descendre la barre en basculant le bassin.', ARRAY['Ischio-jambiers', 'Fessiers', 'Dos'], ARRAY['Barre'], 'strength', false),
('Hip thrust', 'Exercice ciblant les fessiers', 'Dos sur un banc, pousser les hanches vers le haut.', ARRAY['Fessiers'], ARRAY['Barre', 'Banc'], 'strength', false),
('Mollets debout', 'Extension des mollets debout', 'Se mettre sur la pointe des pieds puis redescendre.', ARRAY['Mollets'], ARRAY['Machine mollets'], 'strength', false),

-- ABDOMINAUX
('Crunch', 'Flexion du buste pour les abdos', 'Allongé sur le dos, relever le buste vers les genoux.', ARRAY['Abdominaux'], ARRAY['Aucun'], 'strength', false),
('Planche', 'Gainage statique', 'Position de pompe sur les coudes, maintenir la position.', ARRAY['Abdominaux', 'Core'], ARRAY['Aucun'], 'strength', false),
('Relevé de jambes', 'Exercice pour les abdos inférieurs', 'Suspendu ou allongé, lever les jambes.', ARRAY['Abdominaux'], ARRAY['Barre de traction'], 'strength', false),
('Russian twist', 'Rotation du buste avec poids', 'Assis, pieds décollés, tourner le buste de gauche à droite.', ARRAY['Abdominaux', 'Obliques'], ARRAY['Poids'], 'strength', false),
('Mountain climbers', 'Exercice dynamique pour les abdos', 'Position de planche, ramener alternativement les genoux vers la poitrine.', ARRAY['Abdominaux', 'Core'], ARRAY['Aucun'], 'strength', false),
('Bicycle crunch', 'Crunch avec mouvement de pédalage', 'Allongé, toucher le coude au genou opposé en alternance.', ARRAY['Abdominaux', 'Obliques'], ARRAY['Aucun'], 'strength', false),

-- CARDIO
('Course à pied', 'Exercice cardiovasculaire de base', 'Courir à un rythme constant ou en intervalles.', ARRAY['Cardio'], ARRAY['Tapis de course'], 'cardio', false),
('Vélo', 'Exercice cardio à faible impact', 'Pédaler à intensité variable selon l''objectif.', ARRAY['Cardio', 'Jambes'], ARRAY['Vélo'], 'cardio', false),
('Rameur', 'Cardio complet sollicitant tout le corps', 'Tirer et pousser en coordonnant jambes et bras.', ARRAY['Cardio', 'Corps entier'], ARRAY['Rameur'], 'cardio', false),
('Corde à sauter', 'Exercice cardio intense', 'Sauter à la corde en variant les techniques.', ARRAY['Cardio', 'Mollets'], ARRAY['Corde à sauter'], 'cardio', false),
('Burpees', 'Exercice complet haute intensité', 'Enchaîner squat, planche, pompe et saut.', ARRAY['Cardio', 'Corps entier'], ARRAY['Aucun'], 'cardio', false),
('Jumping jacks', 'Exercice cardio simple', 'Sauter en écartant bras et jambes.', ARRAY['Cardio'], ARRAY['Aucun'], 'cardio', false);
