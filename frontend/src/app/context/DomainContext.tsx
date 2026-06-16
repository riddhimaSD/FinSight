import React, { createContext, useContext, useState } from 'react';
import { DOMAIN_MAP, DomainId, ForecastResponse } from '../../services/api';

export type Domain = 'SME Cash Flow' | 'Retail Balance' | 'Agri-Prices';

interface DomainContextType {
  activeDomain: Domain;
  setActiveDomain: (domain: Domain) => void;
  activeDomainId: DomainId;
  forecastData: ForecastResponse | null;
  setForecastData: (data: ForecastResponse | null) => void;
  isLoading: boolean;
  setIsLoading: (v: boolean) => void;
  error: string | null;
  setError: (v: string | null) => void;
  uploadVersion: number;
  incrementUploadVersion: () => void;
}

const DomainContext = createContext<DomainContextType>({
  activeDomain: 'SME Cash Flow',
  setActiveDomain: () => {},
  activeDomainId: 'sme_revenue',
  forecastData: null,
  setForecastData: () => {},
  isLoading: false,
  setIsLoading: () => {},
  error: null,
  setError: () => {},
  uploadVersion: 0,
  incrementUploadVersion: () => {},
});

export const DomainProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeDomain, setActiveDomain] = useState<Domain>('SME Cash Flow');
  const [forecastData, setForecastData] = useState<ForecastResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadVersion, setUploadVersion] = useState(0);

  const incrementUploadVersion = () => {
    setForecastData(null); // Clear stale data
    setUploadVersion(v => v + 1);
  };

  return (
    <DomainContext.Provider value={{
      activeDomain,
      setActiveDomain,
      activeDomainId: DOMAIN_MAP[activeDomain],
      forecastData,
      setForecastData,
      isLoading,
      setIsLoading,
      error,
      setError,
      uploadVersion,
      incrementUploadVersion,
    }}>
      {children}
    </DomainContext.Provider>
  );
};

export const useDomain = () => useContext(DomainContext);
