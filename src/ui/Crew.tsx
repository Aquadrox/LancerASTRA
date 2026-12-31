import {
  ArrowLeft,
  Check,
  LockKeyhole,
  Users,
  Wrench,
  Compass,
  Target,
  Orbit,
  Dice5,
} from "lucide-react";
import { archiveReward } from "../flight/echo";
import { rescuePay } from "../flight/rescue";
import { calibrationPay } from "../flight/lane";
import { aboard, assign, contacts, roster } from "../flight/crew";
import { relayReward, type Legacy } from "../flight/expedition";
import "./crew.css";

const insignia = {
  noor: Wrench,
  yuna: Compass,
  sol: Target,
  lio: Orbit,
  pax: Dice5,
};
type Props = { bank: Legacy; invest: (b: Legacy) => void; close: () => void };
export function Crew({ bank, invest, close }: Props) {
  const seat = aboard(bank);
  return (
    <div className="expedition crew">
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={17} />
            Retour au hangar
          </button>
          <small>
            <Users size={18} /> Station Khepri
          </small>
          <small aria-live="polite">
            {seat ? roster[seat].name + " à bord" : "Siège libre"}
          </small>
        </div>
        <div>
          <h1>Équipage</h1>
          <p>
            Choisis un spécialiste pour la prochaine expédition. Tu peux changer
            gratuitement avant le départ.
          </p>
        </div>
        <div className="roster">
          {contacts.map((id) => {
            const person = roster[id],
              Icon = insignia[id],
              active = seat === id,
              ready = person.available(bank);
            return (
              <div
                key={id}
                className={active ? "assigned" : ready ? "ready" : "unmet"}
              >
                <div className="badge">
                  <Icon size={24} />
                </div>
                <div>
                  <small>{person.role}</small>
                  <strong>{person.name}</strong>
                </div>
                <span>{person.effect}</span>
                {ready ? (
                  <button
                    className={active ? "" : "engage"}
                    onClick={() =>
                      invest(assign(bank, active ? undefined : id))
                    }
                  >
                    {active ? (
                      <>
                        <Check size={16} />
                        Débarquer {person.name}
                      </>
                    ) : (
                      "Embarquer " + person.name
                    )}
                  </button>
                ) : (
                  <div className="crew-goal">
                    <LockKeyhole size={15} />
                    {person.goal}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {seat === "pax" && (
          <div className="relay-brief" aria-live="polite">
            <strong>Pax · Sous le radar</strong>
            {bank.paxPaid === 2
              ? "Deux contrôles et les médicaments sont passés. La clinique de Nacre te doit une fière chandelle."
              : bank.paxPaid
                ? "La clinique a reçu le colis. Personne ne nous a suivis."
                : "Une clinique attend ces médicaments. Charge le colis au premier saut. Évite le contrôle puis extrais pour 90 CR ou risque un second passage pour 180 CR."}
          </div>
        )}
        {seat === "lio" && (
          <div className="relay-brief" aria-live="polite">
            <strong>Lio · Échos de l’Aurore</strong>
            {bank.survey === "rubis"
              ? "Les archives sont intactes. J’ai retrouvé les relevés de mon ancien labo. Merci !"
              : bank.survey === "crédits"
                ? "Les archives sont déjà sur le marché. Au moins, on sait que la sonde a survécu."
                : bank.survey === "localisée"
                  ? "La cache est localisée. Rapporte-moi les archives depuis le secteur libre. Récompense · " +
                    archiveReward(bank)
                  : "Mes données ont disparu avec l’Aurore. En secteur libre, suis les deux balises et confie-moi les archives. Récompense · " +
                    archiveReward(bank)}
          </div>
        )}
        {seat === "sol" && (
          <div className="relay-brief" aria-live="polite">
            <strong>Sol · Une place à bord</strong>
            {bank.pilotRescued
              ? "Ma sœur est rentrée. Iris l’a retrouvée grâce à toi. On vous doit une fière chandelle."
              : "Ma sœur a lancé un SOS près du convoi. Pendant l’escorte de Mira, envoie Iris chercher sa capsule et protège le cargo. Je te verse " +
                rescuePay +
                " CR à l’arrivée."}
          </div>
        )}
        {seat === "yuna" && (
          <div className="relay-brief" aria-live="polite">
            <strong>Yuna · Ligne de lumière</strong>
            {bank.laneMapped
              ? "La ligne est stable. Mes pilotes peuvent reprendre leurs rotations de nuit."
              : "Mes pilotes perdent le signal entre les quais. En secteur libre, active la voie rapide et traverse les trois anneaux. Je te verse " +
                calibrationPay +
                " CR à l’arrivée."}
          </div>
        )}
        {seat === "noor" && (
          <div className="relay-brief" aria-live="polite">
            <strong>Noor · Dernier relais</strong>
            {bank.relayDelivered
              ? "Journal restauré. J’ai enfin retrouvé les voix de mon équipe."
              : "Mon équipe a laissé un journal de bord. Au premier saut, prends la route à danger élevé. Récupère le journal après le combat et extrais-le. Récompense unique · " +
                relayReward(bank)}
          </div>
        )}
      </div>
    </div>
  );
}
