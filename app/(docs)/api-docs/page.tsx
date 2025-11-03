'use client';

import { useEffect, useState } from 'react';

import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

const ApiDocsPage = () => {
  const [spec, setSpec] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSpec = async () => {
      try {
        const response = await fetch('/api/openapi');
        if (!response.ok) {
          throw new Error(`Failed to load spec (${response.status})`);
        }
        const json = await response.json();
        setSpec(json);
      } catch (err) {
        console.error(err);
        setError('스펙을 불러오지 못했습니다. 새로고침 하거나 콘솔을 확인하세요.');
      }
    };

    loadSpec();
  }, []);

  if (error) {
    return <p className="p-6 text-sm text-red-500">{error}</p>;
  }

  if (!spec) {
    return <p className="p-6 text-sm text-muted-foreground">Loading OpenAPI spec...</p>;
  }

  return (
    <div className="min-h-screen bg-white">
      <SwaggerUI spec={spec} docExpansion="list" />
    </div>
  );
};

export default ApiDocsPage;

