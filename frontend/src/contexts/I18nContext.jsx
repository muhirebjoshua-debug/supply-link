import React, { createContext, useContext, useEffect, useState } from "react";

const STRINGS = {
    EN: {
        nav_products: "Products",
        nav_login: "Login",
        nav_register: "Join",
        nav_cart: "Cart",
        nav_dashboard: "Dashboard",
        nav_logout: "Logout",
        hero_tag: "Rwanda B2B Marketplace",
        hero_title: "Smart Supply. Better Prices. Faster Delivery.",
        hero_sub:
            "SupplyLink connects business owners with trusted local suppliers. Wholesale prices, MoMo & Airtel payments, tracked deliveries.",
        cta_start: "Start Ordering",
        cta_supplier: "Become a Supplier",
        featured: "Featured products",
        categories: "Browse categories",
        how: "How it works",
        trusted: "Trusted by businesses across Rwanda",
        search_placeholder: "Search products, suppliers…",
        add_to_cart: "Add to cart",
        buy_now: "Buy now",
        checkout: "Checkout",
        out_of_stock: "Out of stock",
        in_stock: "In stock",
    },
    RW: {
        nav_products: "Ibicuruzwa",
        nav_login: "Injira",
        nav_register: "Iyandikishe",
        nav_cart: "Agatebo",
        nav_dashboard: "Imbonerahamwe",
        nav_logout: "Sohoka",
        hero_tag: "Isoko rya B2B mu Rwanda",
        hero_title: "Itanga ryumvikana. Ibiciro byiza. Itangwa ryihuse.",
        hero_sub:
            "SupplyLink ihuza abacuruzi n'abatanga bizeye. Ibiciro by'ubucuruzi bunini, MoMo na Airtel, itangwa rikurikiranwa.",
        cta_start: "Tangira gutumiza",
        cta_supplier: "Ba umutanga",
        featured: "Ibicuruzwa byatoranijwe",
        categories: "Hitamo urwego",
        how: "Uko bikora",
        trusted: "Yizerwa n'amasosiyete mu Rwanda",
        search_placeholder: "Shakisha ibicuruzwa, abatanga…",
        add_to_cart: "Shyira mu gatebo",
        buy_now: "Gura ubu",
        checkout: "Ishyura",
        out_of_stock: "Byashize",
        in_stock: "Biraboneka",
    },
    FR: {
        nav_products: "Produits",
        nav_login: "Connexion",
        nav_register: "S'inscrire",
        nav_cart: "Panier",
        nav_dashboard: "Tableau de bord",
        nav_logout: "Déconnexion",
        hero_tag: "Marché B2B du Rwanda",
        hero_title: "Approvisionnement intelligent. Meilleurs prix. Livraison rapide.",
        hero_sub:
            "SupplyLink relie les entrepreneurs à des fournisseurs locaux de confiance. Prix de gros, paiements MoMo et Airtel, livraisons suivies.",
        cta_start: "Commencer à commander",
        cta_supplier: "Devenir fournisseur",
        featured: "Produits en vedette",
        categories: "Parcourir les catégories",
        how: "Comment ça marche",
        trusted: "Plébiscité par les entreprises du Rwanda",
        search_placeholder: "Rechercher produits, fournisseurs…",
        add_to_cart: "Ajouter au panier",
        buy_now: "Acheter",
        checkout: "Paiement",
        out_of_stock: "Rupture de stock",
        in_stock: "En stock",
    },
};

const I18nCtx = createContext(null);
export const useI18n = () => useContext(I18nCtx);

export default function I18nProvider({ children }) {
    const [lang, setLang] = useState(() => localStorage.getItem("sl_lang") || "EN");
    useEffect(() => {
        localStorage.setItem("sl_lang", lang);
    }, [lang]);
    const t = (key) => STRINGS[lang]?.[key] || STRINGS.EN[key] || key;
    return (
        <I18nCtx.Provider value={{ lang, setLang, t, languages: Object.keys(STRINGS) }}>
            {children}
        </I18nCtx.Provider>
    );
}
