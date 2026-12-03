# Parity: instance management (`root-admin-app`)

Step 10. Paths are relative to `packages/root-admin-app/src`. The new design uses blue instead of green.

E2E: `rootAdmin.cy.ts`.

-   [ ] `/` goes to `/admin` or `/login`; both guarded by `localStorage root-admin-user` with the root role — rootAdminIndex.tsx
-   [ ] Login "Sign In": username, password, "Login"; errors "Invalid role for user" / "Invalid username or password" (labels in English today) — LoginForm.tsx
-   [ ] App bar "Configuration des instances", system load gauges, "Déconnexion" — rootAdminIndex.tsx
-   [ ] Gauges CPU, memory, storage with color gradient and tooltips "Processeur : utilisation …", "Mémoire : …", "Stockage : …"; refreshed every 30 s — SystemLoad.tsx
-   [ ] Grid: "ID", "Nom" (public link and admin link, both new tab), "Description", "Auteur", "Créée le" (fr date), "Données", "Données publiées" (Oui / Non), "Taille Base de données", "Modifier", "Supprimer" (none for `default`) — Tenants.tsx, useTenants.ts
-   [ ] Toolbar "Colonnes", "Filtres", "Densité", "Ajouter"; loading; error "Erreur lors du chargement des instances: …"
-   [ ] Create "Créer une nouvelle instance": "Nom" sanitized (deburr, dash, lowercase, max length), forbidden-name error and helper; "Description", "Auteur"; "Annuler" / "Créer" (disabled for a forbidden name) — CreateTenantDialog.tsx
-   [ ] Update "Modifier instance: <name>": "Description", "Auteur", "Username", "Password" (required); "Annuler" / "Modifier" — UpdateTenantDialog.tsx
-   [ ] Delete "Confirmer la suppression de : <name>": "Taper le nom de l'instance pour confirmer la suppression", "Supprimer la base de données correspondante" (checked by default), "Supprimer" only when the name matches — DeleteTenantDialog.tsx
-   [ ] Toasts top-right "Instance créée / modifiée / supprimée", "Action non autorisée", creation / update / deletion errors; 401 logs out — useAddTenant.ts, useUpdateTenant.ts, useRemoveTenant.ts
