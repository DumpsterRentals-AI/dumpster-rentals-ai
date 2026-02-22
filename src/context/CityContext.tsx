import { createContext, useContext, useMemo, ReactNode } from "react";

interface CityInfo {
  city: string;
  state: string;
}

const cityMap: Record<string, CityInfo> = {
  "loudoundumpsterrental.com": { city: "Loudoun County", state: "VA" },
  "leesburgdumpsters.com": { city: "Leesburg", state: "VA" },
  "herndondumpsterrental.com": { city: "Herndon", state: "VA" },
  "restondumpsterrental.com": { city: "Reston", state: "VA" },
  "centrevilledumpsterrental.com": { city: "Centreville", state: "VA" },
  "chantillydumpsterrental.com": { city: "Chantilly", state: "VA" },
  "fairfaxdumpster.com": { city: "Fairfax", state: "VA" },
  "tysonsdumpsterrental.com": { city: "Tysons", state: "VA" },
  "mcleandumpsterrental.com": { city: "McLean", state: "VA" },
  "viennadumpsterrental.com": { city: "Vienna", state: "VA" },
  "roundhilldumpsterrental.com": { city: "Round Hill", state: "VA" },
  "purcellvilledumpsterrental.com": { city: "Purcellville", state: "VA" },
  "haymarketdumpsterrental.com": { city: "Haymarket", state: "VA" },
};

const defaultCity: CityInfo = { city: "Northern Virginia", state: "VA" };

const CityContext = createContext<CityInfo>(defaultCity);

export const useCity = () => useContext(CityContext);

export const CityProvider = ({ children }: { children: ReactNode }) => {
  const cityInfo = useMemo(() => {
    const hostname = window.location.hostname;
    return cityMap[hostname] ?? defaultCity;
  }, []);

  return <CityContext.Provider value={cityInfo}>{children}</CityContext.Provider>;
};
