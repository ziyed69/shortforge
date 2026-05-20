# ShortForge

SaaS TikTok / Shorts — **pas de gratuit**. Tunnel : **essai 3 €** → **Creator 19 €/mois**.

## Modèle

| Étape | Prix | Contenu |
|-------|------|---------|
| Essai | **3 €** one-shot (1× / appareil) | **1** génération · filigrane léger |
| Creator | **19 €/mo** | **200** crédits / mois · pack complet · sans filigrane |

Constantes : `lib/limits.ts` (`TRIAL_DAYS`, `TRIAL_CREDITS`, `CREATOR_MONTHLY_CAP`).

## Stripe

1. Produit **paiement unique ~3 €** → `STRIPE_PRICE_TRIAL` (ou `STRIPE_PRICE_STARTER`)
2. Abonnement **~19 €/mois** → `STRIPE_PRICE_CREATOR`

## Lancer

```bash
cd shortforge
npm install
npm run dev
```

Port **3001**.
