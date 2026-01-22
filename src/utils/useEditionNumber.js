import { useEffect, useState } from "react";

const EDITION_STORAGE_KEY = "editionNumber";

export function useEditionNumber() {
  const [editionNumber, setEditionNumber] = useState(null);

  useEffect(() => {
    let parsedNumber = null;
    try {
      const stored = localStorage.getItem(EDITION_STORAGE_KEY);
      if (stored) {
        const parsed = Number.parseInt(stored, 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          parsedNumber = parsed;
          setEditionNumber(parsed);
          return;
        }
      }
    } catch (error) {
      console.warn("Failed to read edition number", error);
    }

    const fetchEditionNumber = async () => {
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
        localStorage.setItem(EDITION_STORAGE_KEY, String(nextNumber));
        setEditionNumber(nextNumber);
      } catch (error) {
        console.warn("Failed to fetch edition number", error);
      }
    };

    if (parsedNumber === null) {
      void fetchEditionNumber();
    }
  }, []);

  return { editionNumber };
}
