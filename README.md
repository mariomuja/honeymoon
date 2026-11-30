# Honeymoon Löffel

Fiktiver Shop für Kleinkind-Menüs: https://honeymoon-shop.vercel.app

`honeymoon.vercel.app` war bereits belegt. Bestellung, Lieferung und Bezahlung laufen nur im Browser. Es gibt keinen Zahlungsdienst und keine Küche.

Die Seiten:

- `index.html` zeigt zehn Menüs aus Essen, Getränk und Dessert.
- `kasse.html` nimmt eine erfundene Adresse und eine Kartennummer entgegen und markiert die Bestellung als bezahlt.
- `danke.html` zeigt die simulierte Quittung.
- `bewertung.html` lässt die Auslieferung mit bis zu fünf Sternen bewerten.

Kartendaten bleiben nicht gespeichert. Der Korb liegt in `localStorage`, die letzte Bestellung in `sessionStorage`.
