import { useEffect, useState } from "react";

const EDITION_STORAGE_KEY = "editionNumber";
const EDITION_EPOCH_KEY = "editionEpoch";

export function useEditionNumber() {
  const [editionNumber, setEditionNumber] = useState(null);

  useEffect(() => {
    let localNumber = null;
    let localEpoch = null;
    try {
      const stored = localStorage.getItem(EDITION_STORAGE_KEY);
      if (stored) {
        const parsed = Number.parseInt(stored, 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          localNumber = parsed;
        }
      }
    } catch (error) {
      console.warn("Failed to read edition number", error);
    }

    try {
      const storedEpoch = localStorage.getItem(EDITION_EPOCH_KEY);
      if (storedEpoch) {
        localEpoch = storedEpoch;
      }
    } catch (error) {
      console.warn("Failed to read edition epoch", error);
    }

    const fetchEditionEpoch = async () => {
      try {
        const response = await fetch("/api/edition-number", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch edition epoch (${response.status})`);
        }
        const data = await response.json();
        const epoch =
          typeof data?.editionEpoch === "string" && data.editionEpoch.length
            ? data.editionEpoch
            : null;
        return epoch;
      } catch (error) {
        console.warn("Failed to fetch edition epoch", error);
        return null;
      }
    };

    const persistEditionNumber = (nextNumber, nextEpoch) => {
      try {
        if (nextEpoch) {
          localStorage.setItem(EDITION_EPOCH_KEY, nextEpoch);
        }
        localStorage.setItem(EDITION_STORAGE_KEY, String(nextNumber));
      } catch (error) {
        console.warn("Failed to persist edition number", error);
      }
      setEditionNumber(nextNumber);
    };

    const allocateEditionNumber = async (epochHint) => {
      try {
        const response = await fetch("/api/edition-number", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch edition number (${response.status})`);
        }
        const data = await response.json();
        const nextNumber = Number.parseInt(data?.editionNumber, 10);
        if (!Number.isFinite(nextNumber) || nextNumber <= 0) {
          return;
        }
        const nextEpoch =
          typeof data?.editionEpoch === "string" && data.editionEpoch.length
            ? data.editionEpoch
            : epochHint;
        persistEditionNumber(nextNumber, nextEpoch);
      } catch (error) {
        console.warn("Failed to fetch edition number", error);
      }
    };

    const resolveEditionNumber = async () => {
      const serverEpoch = await fetchEditionEpoch();
      if (!serverEpoch) {
        if (localNumber !== null) {
          setEditionNumber(localNumber);
          return;
        }
        await allocateEditionNumber(null);
        return;
      }

      if (localNumber !== null && localEpoch === serverEpoch) {
        setEditionNumber(localNumber);
        return;
      }

      try {
        localStorage.setItem(EDITION_EPOCH_KEY, serverEpoch);
        localStorage.removeItem(EDITION_STORAGE_KEY);
      } catch (error) {
        console.warn("Failed to update edition epoch", error);
      }

      await allocateEditionNumber(serverEpoch);
    };

    void resolveEditionNumber();
  }, []);

  return { editionNumber };
}
