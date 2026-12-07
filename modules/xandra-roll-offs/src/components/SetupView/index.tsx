import { useRef, useState } from "react";
import type { RollOffViewModel } from "../../foundry/prepareViewModel";

const label = (key: string) => game.i18n.localize(`XANDRA_ROLL_OFFS.${key}`);

interface SetupViewProps {
  model: RollOffViewModel;
  onStart: (config: {
    dieType: string;
    winsNeeded: number;
    participants: string[];
    participantType: "actor";
  }) => Promise<boolean>;
}

const SetupView = ({ model, onStart }: SetupViewProps) => {
  const characters = model.characters ?? [];
  const [search, setSearch] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const query = search.trim().toLocaleLowerCase();
  const visibleCharacters = characters
    .filter((actor) => !query || [actor.name, ...actor.controllers].some((name) => name.toLocaleLowerCase().includes(query)))
    .sort((a, b) => Number(b.controllers.length > 0) - Number(a.controllers.length > 0) || a.name.localeCompare(b.name));
  const visibleIds = new Set(visibleCharacters.map((actor) => actor.id));
  const [selected, setSelected] = useState<string[]>(() => characters.filter((actor) => actor.connected).map((actor) => actor.id));
  const [dieType, setDieType] = useState(model.defaultDieType);
  const [winsNeeded, setWinsNeeded] = useState(model.defaultWinsNeeded);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const participants = selected.filter((id) => characters.some((actor) => actor.id === id));
  const selection = new Set(selected);
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  const start = async () => {
    if (
      busy ||
      participants.length < 2 ||
      !Number.isInteger(winsNeeded) ||
      winsNeeded < 1 ||
      winsNeeded > 20
    )
      return;
    setBusy(true);
    setError("");
    try {
      const accepted = await onStart({
        dieType,
        winsNeeded,
        participants,
        participantType: "actor",
      });
      if (!accepted)
        setError(
          game.i18n.localize("XANDRA_ROLL_OFFS.Errors.NeedTwoParticipants"),
        );
    } catch {
      setError(
        game.i18n.localize("XANDRA_ROLL_OFFS.Errors.NeedTwoParticipants"),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="xro-window-body xro-empty"
      onKeyDownCapture={(event) => {
        if (event.key === "Tab") setKeyboardFocus(true);
      }}
    >
      <header className="xro-setup-banner">
        <div className="xro-setup-banner-copy">
          {model.isGM && <span className="xro-header-eyebrow">{label("Labels.ChoosePlayers")}</span>}
          <strong>
            {label(model.isGM ? "Labels.StartHeading" : "Labels.NoActiveRollOff")}
          </strong>
        </div>
        {model.isGM && (
          <span className="xro-gm-selection-count" aria-live="polite">
            {game.i18n.format("XANDRA_ROLL_OFFS.Labels.SelectedCount", { count: participants.length })}
          </span>
        )}
      </header>
      {model.isGM && (
        <div className="xro-empty-content">
          <div className="xro-gm-participants xro-gm-participants--full">
            <div className="xro-gm-roster">
            <div
              className="xro-gm-selection-actions"
              role="group"
              aria-label={label("Labels.Participants")}
            >
              <button
                type="button"
                disabled={busy || !visibleCharacters.length}
                onClick={() => setSelected((current) => [...new Set([...current, ...visibleIds])])}
              >
                {label(query ? "Actions.SelectMatches" : "Actions.SelectAll")}
              </button>
              <button type="button" disabled={busy || !visibleCharacters.length}
                onClick={() => setSelected((current) => query ? current.filter((id) => !visibleIds.has(id)) : [])}>
                {label(query ? "Actions.ClearMatches" : "Actions.Clear")}
              </button>
              <div className="xro-roster-search">
                <i className="fas fa-magnifying-glass" aria-hidden="true" />
                <input ref={searchInput} type="search" value={search} disabled={busy}
                  aria-label={label("Labels.SearchCharacters")}
                  placeholder={label("Labels.SearchCharacters")}
                  onChange={(event) => setSearch(event.target.value)} />
                {search && <button type="button" disabled={busy}
                  aria-label={label("Actions.ClearSearch")} title={label("Actions.ClearSearch")}
                  onClick={() => { setSearch(""); searchInput.current?.focus(); }}>
                  <i className="fas fa-xmark" aria-hidden="true" />
                </button>}
              </div>
            </div>
            <div className="xro-gm-user-list" role="group" aria-label={label("Labels.Participants")}>
              {visibleCharacters.map((user) => {
                const selectedRow = selection.has(user.id);
                const contents = <>
                  <span className="xro-gm-user-portrait">
                    <img className="xro-gm-user-avatar" src={user.avatar} alt="" />
                    <span
                      className={`xro-gm-user-status ${user.connected ? "xro-gm-user-status--online" : "xro-gm-user-status--offline"}`}
                      title={user.controllers.length ? label(user.connected ? "Labels.Online" : "Labels.Offline") : label("Labels.GMControlled")}
                    />
                  </span>
                  <span className="xro-character-copy">
                    <span className="xro-gm-user-name" title={user.name}>{user.name}</span>
                    <span className="xro-character-controller" title={user.controllers.join(", ") || label("Labels.GMControlled")}>
                      {user.controllers.length > 0 && <i className="fas fa-user-group" aria-hidden="true" />}
                      {user.controllers.join(", ") || label("Labels.GMControlled")}
                    </span>
                  </span>
                  <span className="xro-gm-user-check" aria-hidden="true">
                    <i className="fas fa-check" />
                  </span>
                </>;
                const className = `xro-gm-user-row ${selectedRow ? "xro-gm-user-row--selected" : ""}`;
                return (
                <button
                  type="button"
                  key={user.id}
                  className={className}
                  data-selected={selectedRow}
                  aria-pressed={selectedRow}
                  disabled={busy}
                  onClick={() => toggle(user.id)}
                >
                  {contents}
                </button>
                );
              })}
              {!characters.length && <p className="xro-setup-error">{label("Labels.NoCharacters")}</p>}
              {characters.length > 0 && !visibleCharacters.length && <p className="xro-roster-empty" role="status">{label("Labels.NoMatchingCharacters")}</p>}
            </div>
            </div>
          </div>
          <div className="xro-gm-footer">
            <div
              className="xro-setup-actionbar"
              data-keyboard-focus={keyboardFocus}
              onPointerDownCapture={() => setKeyboardFocus(false)}
            >
              <div className="xro-gm-row xro-gm-rules-row">
              <label className="xro-gm-field">
                <span className="xro-gm-field-label">
                  {label("Labels.DieType")}
                </span>
                <select
                  name="dieType"
                  className="xro-gm-select"
                  value={dieType}
                  onChange={(event) => setDieType(event.target.value)}
                >
                  {model.dieChoices.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="xro-gm-field">
                <span className="xro-gm-field-label">
                  {label("Labels.WinsNeeded")}
                </span>
                <input
                  type="number"
                  name="winsNeeded"
                  min="1"
                  max="20"
                  value={winsNeeded}
                  className="xro-gm-input"
                  onChange={(event) =>
                    setWinsNeeded(Number(event.target.value))
                  }
                />
              </label>
            </div>
            <button
              type="button"
              className="xro-gm-start-btn"
              disabled={
                busy ||
                participants.length < 2 ||
                !Number.isInteger(winsNeeded) ||
                winsNeeded < 1 ||
                winsNeeded > 20
              }
              onClick={() => void start()}
            >
              {label("Actions.Start")}
              <span aria-hidden="true">→</span>
            </button>
            </div>
            {error && (
              <p className="xro-setup-error" role="alert">{error}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SetupView;
