import { readFileSync } from "node:fs";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { App } from "./App";
import { changerLangue } from "./lib/langue";

// Le globe demande une carte graphique : ici, on vérifie le texte et les gestes, sur les vraies données
vi.mock("./globe/globe", () => {
  throw new Error("pas de WebGL");
});
beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("scrollTo", () => Promise.resolve()); // comme les Chrome récents
  vi.stubGlobal("fetch", async (u: string) => {
    const corps = readFileSync(`public${u}`, "utf8");
    return new Response(corps, { headers: { "content-type": "application/json" } });
  });
});
const ouvrir = (chemin = "/") => render(<MemoryRouter initialEntries={[chemin]}><App /></MemoryRouter>);
const titre = () => screen.findByRole("heading", { level: 1 }).then((h) => h.textContent!.replace(/\s+/g, " "));

it("ouvre sur le cacao de Côte d'Ivoire", async () => {
  ouvrir();
  expect(await titre()).toBe("Le cacao de Côte d’Ivoire part d’abord aux Pays-Bas");
  expect(screen.getAllByRole("listitem")).toHaveLength(6);
  expect(document.title).toBe("Cacao : Côte d’Ivoire | Yoon");
  expect(await screen.findByText(/n’affiche pas la 3D/)).toBeInTheDocument();
});

it("change tout quand on choisit un autre aliment, la couleur comprise", async () => {
  const { container } = ouvrir();
  await titre();
  const fond = () => container.querySelector<HTMLElement>(".page")!.style.getPropertyValue("--fond");
  const avant = fond();
  const canvas = container.querySelector("canvas");
  await userEvent.click(screen.getByRole("button", { name: "Banane" }));
  await waitFor(async () => expect(await titre()).toMatch(/^Les bananes d’Équateur partent d’abord/));
  expect(fond()).not.toBe(avant);
  // Le même globe d'un aliment à l'autre : le reconstruire figerait l'écran
  expect(container.querySelector("canvas")).toBe(canvas);
});

it("montre les achats d'un pays qui ne vend pas, et passe au client d'un clic", async () => {
  ouvrir("/cacao/tr");
  expect(await titre()).toBe("Le cacao qui arrive en Turquie vient d’abord de Côte d’Ivoire");
  await userEvent.click(screen.getByRole("button", { name: /^Ghana/ }));
  await waitFor(async () => expect(await titre()).toMatch(/^Le cacao du Ghana part d’abord/));
});

it("montre tous les pays, et on peut en choisir un", async () => {
  ouvrir("/riz/in");
  await titre();
  await userEvent.click(screen.getByRole("button", { name: "Voir les 157 pays" }));
  const boite = await screen.findByRole("dialog", { name: "157 pays acheteurs" });
  expect(within(boite).getAllByRole("listitem")).toHaveLength(157);
  await userEvent.click(within(boite).getByRole("button", { name: /^Togo/ }));
  await waitFor(async () => expect(await titre()).toMatch(/^Le riz qui arrive au Togo/));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("passe de ce que le pays vend à ce qu'il achète, et revient", async () => {
  ouvrir("/oignon/nl");
  expect(await titre()).toBe("Les oignons des Pays-Bas partent d’abord au Sénégal");
  await userEvent.click(screen.getByRole("button", { name: "Voir ce que le pays achète" }));
  await waitFor(async () => expect(await titre()).toMatch(/^Les oignons qui arrivent aux Pays-Bas viennent d’abord/));
  await userEvent.click(screen.getByRole("button", { name: "Voir ce que le pays vend" }));
  await waitFor(async () => expect(await titre()).toMatch(/^Les oignons des Pays-Bas partent/));
});

it("cherche un pays dans la liste ouverte depuis le titre", async () => {
  ouvrir("/riz/in");
  await titre();
  await userEvent.click(screen.getByRole("button", { name: "Inde" }));
  const boite = await screen.findByRole("dialog");
  await userEvent.type(within(boite).getByRole("searchbox"), "senegal{Enter}");
  await waitFor(async () => expect(await titre()).toMatch(/^Le riz qui arrive au Sénégal vient d’abord d’Inde/));
});

it("change d'année, et prévient quand les chiffres sont provisoires", async () => {
  ouvrir("/cacao/ci?an=2024");
  expect(await screen.findByText(/Chiffres provisoires/)).toBeInTheDocument();
  expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "2024");
});

it("signale les reventes d'un pays qui ne récolte pas", async () => {
  ouvrir("/orange/nl?sens=vente");
  expect(await screen.findByText(/ce sont surtout des reventes/)).toBeInTheDocument();
});

it("dit qui perdrait le plus si un pays gardait tout", async () => {
  ouvrir("/et-si/cacao/ci");
  expect(await titre()).toBe("Et si la Côte d’Ivoire gardait tout son cacao");
  const parts = screen.getAllByText(/^− \d+/).map((x) => parseInt(x.textContent!.slice(2)));
  expect(parts).toHaveLength(5);
  expect([...parts].sort((a, b) => b - a)).toEqual(parts);
});

it("compose une assiette", async () => {
  ouvrir("/assiette");
  expect(await titre()).toBe("Un thiéboudienne au Sénégal");
  const chine = await screen.findByText(/% de Chine/, { selector: ".fort" });
  expect(chine.closest("li")).toHaveTextContent("Concentré de tomate");
});

it.each(["/", "/cacao/tr", "/riz/monde", "/et-si/ble/ru", "/assiette/pizza/sn", "/methode"])("ne laisse aucun français en anglais : %s", async (page) => {
  changerLangue("en");
  const { container } = ouvrir(page);
  await titre();
  const texte = [container.textContent!, ...[...container.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label")!)].join(" ").replaceAll("Côte d’Ivoire", "").replaceAll("FR, français", "").replaceAll("Réunion", "");
  expect(texte).not.toMatch(/[éèêàçœ]|\u00a0[:;%]|\b(le|la|les|des|du|une|pays|et|vers|pour|dans|achats?)\b/i);
});

it("montre les volumes de chaque année, et leur évolution", async () => {
  const { container } = ouvrir("/cacao/ci");
  await titre();
  expect(container.querySelectorAll(".colline i")).toHaveLength(30);
  expect(screen.getByText("Ventes du pays multipliées par 2,1 depuis 1995")).toBeInTheDocument();
  expect(container.querySelector(".annees output")).toHaveTextContent("20231,4 Mt");
});

it("ne compare pas une année provisoire", async () => {
  ouvrir("/cacao/ci?an=2024");
  expect(await screen.findByText("Ventes du pays, de 1995 à 2024")).toBeInTheDocument();
});

it("change de plat depuis la barre, sans changer de pays", async () => {
  ouvrir("/assiette/pizza/sn");
  expect(await titre()).toBe("Une pizza au Sénégal");
  await userEvent.click(screen.getByRole("button", { name: "Mafé" }));
  await waitFor(async () => expect(await titre()).toBe("Un mafé au Sénégal"));
});

it("change d'aliment sur « Et si »", async () => {
  ouvrir("/et-si/cacao/ci");
  await titre();
  await userEvent.click(screen.getByRole("button", { name: "Vanille" }));
  await waitFor(async () => expect(await titre()).toBe("Et si Madagascar gardait toute sa vanille"));
});

it("tire une page au hasard, jamais vide", async () => {
  ouvrir("/cacao/ci");
  const avant = await titre();
  await userEvent.click(screen.getByRole("button", { name: "Au hasard" }));
  await waitFor(async () => expect(await titre()).not.toBe(avant));
  expect(await titre()).not.toMatch(/rien de déclaré/);
});

it("copie le lien de la page, avec la langue", async () => {
  const u = userEvent.setup();
  ouvrir("/riz/in?an=2010");
  await titre();
  await u.click(screen.getByRole("button", { name: "Partager" }));
  expect(await screen.findByText("Lien copié")).toBeInTheDocument();
  expect(await navigator.clipboard.readText()).toMatch(/\/riz\/in\?an=2010&lang=fr$/);
});
