import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Copy,
  Check,
  Download,
  KeyRound,
  ShieldCheck,
  Layers,
  Database,
  Search,
  History,
  FileCode,
  BookOpen,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { apiClient, API_BASE_URL } from '../api/client';

export const ApiDocsPage: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('alex_live_your_client_id');
  const [activeTab, setActiveTab] = useState<'curl' | 'nodejs' | 'python'>('curl');
  const [baseUrl, setBaseUrl] = useState<string>(
    API_BASE_URL.startsWith('http') ? API_BASE_URL : 'http://localhost:4000/v1'
  );

  useEffect(() => {
    const fetchCreds = async () => {
      try {
        const res = await apiClient.get('/credentials');
        if (res.data?.success && res.data.data.length > 0) {
          setCredentials(res.data.data);
          setSelectedClientId(res.data.data[0].clientId);
        }
      } catch (e) {
        // Fallback to placeholder if credentials cannot be fetched
      }
    };
    fetchCreds();
  }, []);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const downloadPostmanCollection = () => {
    const collection = {
      info: {
        name: 'Alexandria Storage Platform API',
        description: 'Complete API collection for Alexandria multi-tenant, metadata-driven object storage.',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      },
      variable: [
        { key: 'baseUrl', value: baseUrl, type: 'string' },
        { key: 'clientId', value: selectedClientId, type: 'string' },
        { key: 'clientSecret', value: 'alex_sec_your_client_secret', type: 'string' },
        { key: 'accessToken', value: '', type: 'string' },
        { key: 'bucketName', value: 'alexandria', type: 'string' },
        { key: 'req_urc', value: '', type: 'string' },
        { key: 'req_clientTimestamp', value: '', type: 'string' },
      ],
      event: [
        {
          listen: 'prerequest',
          script: {
            exec: [
              "var uuid = pm.variables.replaceIn('{{$guid}}');",
              "pm.collectionVariables.set('req_urc', uuid);",
              "pm.collectionVariables.set('req_clientTimestamp', Date.now().toString());",
            ],
            type: 'text/javascript',
          },
        },
      ],
      item: [
        {
          name: '1. Machine-to-Machine Authentication',
          item: [
            {
              name: 'Exchange Client Credentials for Bearer Token',
              event: [
                {
                  listen: 'test',
                  script: {
                    exec: [
                      'var jsonData = pm.response.json();',
                      'if (jsonData.accessToken) {',
                      '    pm.collectionVariables.set("accessToken", jsonData.accessToken);',
                      '    console.log("Access token saved to collection variable");',
                      '}',
                    ],
                    type: 'text/javascript',
                  },
                },
              ],
              request: {
                method: 'POST',
                header: [
                  { key: 'Content-Type', value: 'application/json' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                body: {
                  mode: 'raw',
                  raw: JSON.stringify(
                    {
                      clientId: '{{clientId}}',
                      clientSecret: '{{clientSecret}}',
                      grantType: 'client_credentials',
                    },
                    null,
                    2
                  ),
                },
                url: {
                  raw: '{{baseUrl}}/auth/token',
                  host: ['{{baseUrl}}'],
                  path: ['auth', 'token'],
                },
                description: 'Exchanges your machine Client ID and Client Secret for a 30-minute storage Bearer access token.',
              },
            },
          ],
        },
        {
          name: '2. Storage Buckets',
          item: [
            {
              name: 'List Accessible Buckets',
              request: {
                method: 'GET',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                url: {
                  raw: '{{baseUrl}}/buckets',
                  host: ['{{baseUrl}}'],
                  path: ['buckets'],
                },
              },
            },
            {
              name: 'Create New Bucket with Schema',
              request: {
                method: 'POST',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'Content-Type', value: 'application/json' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                body: {
                  mode: 'raw',
                  raw: JSON.stringify(
                    {
                      name: 'documents-vault',
                      description: 'Production documents bucket with versioning',
                      versioning: true,
                      metadataSchema: [
                        { name: 'department', type: 'string', required: true, searchable: true, filterable: true },
                        { name: 'documentType', type: 'string', required: true, searchable: true, filterable: true },
                        { name: 'amount', type: 'number', filterable: true, sortable: true },
                        { name: 'isConfidential', type: 'boolean', filterable: true },
                      ],
                    },
                    null,
                    2
                  ),
                },
                url: {
                  raw: '{{baseUrl}}/buckets',
                  host: ['{{baseUrl}}'],
                  path: ['buckets'],
                },
              },
            },
            {
              name: 'Get Bucket Details',
              request: {
                method: 'GET',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                url: {
                  raw: '{{baseUrl}}/buckets/{{bucketName}}',
                  host: ['{{baseUrl}}'],
                  path: ['buckets', '{{bucketName}}'],
                },
              },
            },
          ],
        },
        {
          name: '3. Object Storage & Uploads',
          item: [
            {
              name: 'Upload Object with Metadata (Multipart)',
              request: {
                method: 'POST',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                body: {
                  mode: 'formdata',
                  formdata: [
                    { key: 'file', type: 'file', src: '' },
                    { key: 'path', value: 'invoices/2026/Q1-Report.pdf', type: 'text' },
                    {
                      key: 'metadata',
                      value: JSON.stringify({
                        department: 'Finance',
                        documentType: 'Invoice',
                        amount: 1450.75,
                        isConfidential: true,
                      }),
                      type: 'text',
                    },
                  ],
                },
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/upload',
                  host: ['{{baseUrl}}'],
                  path: ['{{bucketName}}', 'upload'],
                },
                description: 'Uploads an object binary up to 25MB with customizable metadata.',
              },
            },
            {
              name: 'Upload / Put Object by Direct Path',
              request: {
                method: 'PUT',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                body: {
                  mode: 'formdata',
                  formdata: [
                    { key: 'file', type: 'file', src: '' },
                    {
                      key: 'metadata',
                      value: JSON.stringify({ department: 'Engineering' }),
                      type: 'text',
                    },
                  ],
                },
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/object/specs/architecture.pdf',
                  host: ['{{baseUrl}}'],
                  path: ['{{bucketName}}', 'object', 'specs', 'architecture.pdf'],
                },
              },
            },
          ],
        },
        {
          name: '4. Object Download & Retrieval',
          item: [
            {
              name: 'Download Latest Object Binary',
              request: {
                method: 'GET',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/object/invoices/2026/Q1-Report.pdf',
                  host: ['{{baseUrl}}'],
                  path: ['{{bucketName}}', 'object', 'invoices', '2026', 'Q1-Report.pdf'],
                },
              },
            },
            {
              name: 'Download Historical Version',
              request: {
                method: 'GET',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/object/invoices/2026/Q1-Report.pdf/versions/ver_example_version_id',
                  host: ['{{baseUrl}}'],
                  path: [
                    '{{bucketName}}',
                    'object',
                    'invoices',
                    '2026',
                    'Q1-Report.pdf',
                    'versions',
                    'ver_example_version_id',
                  ],
                },
              },
            },
            {
              name: 'Get Object Info & Metadata',
              request: {
                method: 'GET',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/object/invoices/2026/Q1-Report.pdf/info',
                  host: ['{{baseUrl}}'],
                  path: ['{{bucketName}}', 'object', 'invoices', '2026', 'Q1-Report.pdf', 'info'],
                },
              },
            },
            {
              name: 'List Object Versions',
              request: {
                method: 'GET',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/object/invoices/2026/Q1-Report.pdf/versions',
                  host: ['{{baseUrl}}'],
                  path: ['{{bucketName}}', 'object', 'invoices', '2026', 'Q1-Report.pdf', 'versions'],
                },
              },
            },
          ],
        },
        {
          name: '5. Metadata Search & Discovery',
          item: [
            {
              name: 'Simple Query Search',
              request: {
                method: 'GET',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/search?department=Finance',
                  host: ['{{baseUrl}}'],
                  path: ['{{bucketName}}', 'search'],
                  query: [{ key: 'department', value: 'Finance' }],
                },
              },
            },
            {
              name: 'Advanced Multi-Condition Search',
              request: {
                method: 'POST',
                header: [
                  { key: 'Authorization', value: 'Bearer {{accessToken}}' },
                  { key: 'Content-Type', value: 'application/json' },
                  { key: 'urc', value: '{{req_urc}}' },
                  { key: 'unique-reference-code', value: '{{req_urc}}' },
                  { key: 'clientTimestamp', value: '{{req_clientTimestamp}}' },
                ],
                body: {
                  mode: 'raw',
                  raw: JSON.stringify(
                    {
                      filters: [
                        { field: 'department', operator: 'equals', value: 'Finance' },
                        { field: 'amount', operator: 'greaterThanOrEqual', value: 1000 },
                        { field: 'isConfidential', operator: 'equals', value: true },
                      ],
                      logicalOperator: 'AND',
                      sort: { field: 'createdAt', order: 'desc' },
                      pagination: { page: 1, limit: 20 },
                    },
                    null,
                    2
                  ),
                },
                url: {
                  raw: '{{baseUrl}}/{{bucketName}}/search/advanced',
                  host: ['{{baseUrl}}'],
                  path: ['{{bucketName}}', 'search', 'advanced'],
                },
              },
            },
          ],
        },
      ],
    };

    const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Alexandria-Storage-API.postman_collection.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const curlSnippets = {
    auth: `curl -X POST ${baseUrl}/auth/token \\
  -H "Content-Type: application/json" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000" \\
  -d '{
    "clientId": "${selectedClientId}",
    "clientSecret": "alex_sec_your_client_secret_here",
    "grantType": "client_credentials"
  }'`,

    listBuckets: `curl -X GET ${baseUrl}/buckets \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000"`,

    createBucket: `curl -X POST ${baseUrl}/buckets \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000" \\
  -d '{
    "name": "documents",
    "description": "Main documents vault",
    "versioning": true,
    "metadataSchema": [
      { "name": "department", "type": "string", "searchable": true, "filterable": true },
      { "name": "amount", "type": "number", "filterable": true, "sortable": true }
    ]
  }'`,

    uploadMultipart: `curl -X POST ${baseUrl}/alexandria/upload \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000" \\
  -F "file=@/path/to/invoice.pdf" \\
  -F "path=invoices/2026/invoice-001.pdf" \\
  -F 'metadata={"department":"Finance","amount":450.50}'`,

    uploadPut: `curl -X PUT ${baseUrl}/alexandria/object/reports/annual-2026.pdf \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000" \\
  -F "file=@/path/to/annual-2026.pdf" \\
  -F 'metadata={"department":"Executive"}'`,

    downloadLatest: `curl -X GET "${baseUrl}/alexandria/object/invoices/2026/invoice-001.pdf" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000" \\
  --output invoice-001.pdf`,

    downloadVersion: `curl -X GET "${baseUrl}/alexandria/object/invoices/2026/invoice-001.pdf/versions/ver_abc123" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000" \\
  --output invoice-001-v1.pdf`,

    getObjectInfo: `curl -X GET "${baseUrl}/alexandria/object/invoices/2026/invoice-001.pdf/info" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000"`,

    simpleSearch: `curl -X GET "${baseUrl}/alexandria/search?department=Finance" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000"`,

    advancedSearch: `curl -X POST ${baseUrl}/alexandria/search/advanced \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000" \\
  -d '{
    "filters": [
      { "field": "department", "operator": "equals", "value": "Finance" },
      { "field": "amount", "operator": "greaterThanOrEqual", "value": 100 }
    ],
    "logicalOperator": "AND",
    "pagination": { "page": 1, "limit": 20 }
  }'`,

    listVersions: `curl -X GET "${baseUrl}/alexandria/object/invoices/2026/invoice-001.pdf/versions" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000"`,

    deleteObject: `curl -X DELETE "${baseUrl}/alexandria/object/invoices/2026/invoice-001.pdf" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "urc: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "unique-reference-code: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "clientTimestamp: 1710532800000"`,
  };

  const nodeSnippets = {
    auth: `// Node.js (axios) Token Exchange
const axios = require('axios');
const crypto = require('crypto');

async function getAccessToken() {
  const urc = crypto.randomUUID();
  const clientTimestamp = Date.now().toString();

  const res = await axios.post('${baseUrl}/auth/token', {
    clientId: '${selectedClientId}',
    clientSecret: 'alex_sec_your_client_secret_here',
    grantType: 'client_credentials'
  }, {
    headers: {
      'urc': urc,
      'unique-reference-code': urc,
      'clientTimestamp': clientTimestamp
    }
  });
  return res.data.accessToken; // Valid for 30 minutes
}`,

    upload: `// Node.js (FormData + axios) Upload
const FormData = require('form-data');
const fs = require('fs');
const axios = require('axios');
const crypto = require('crypto');

async function uploadFile(token) {
  const form = new FormData();
  form.append('file', fs.createReadStream('./invoice.pdf'));
  form.append('path', 'invoices/2026/invoice-001.pdf');
  form.append('metadata', JSON.stringify({
    department: 'Finance',
    amount: 450.50
  }));

  const urc = crypto.randomUUID();
  const clientTimestamp = Date.now().toString();

  const res = await axios.post('${baseUrl}/alexandria/upload', form, {
    headers: {
      ...form.getHeaders(),
      Authorization: \`Bearer \${token}\`,
      'urc': urc,
      'unique-reference-code': urc,
      'clientTimestamp': clientTimestamp
    }
  });
  console.log('Uploaded object:', res.data);
}`,
  };

  const pythonSnippets = {
    auth: `# Python (requests) Token Exchange
import requests
import uuid
import time

def get_access_token():
    ref_code = str(uuid.uuid4())
    client_ts = str(int(time.time() * 1000))

    headers = {
        'urc': ref_code,
        'unique-reference-code': ref_code,
        'clientTimestamp': client_ts
    }
    res = requests.post('${baseUrl}/auth/token', json={
        'clientId': '${selectedClientId}',
        'clientSecret': 'alex_sec_your_client_secret_here',
        'grantType': 'client_credentials'
    }, headers=headers)
    return res.json()['accessToken']`,

    upload: `# Python Upload with Metadata
import requests
import json
import uuid
import time

def upload_file(token):
    ref_code = str(uuid.uuid4())
    client_ts = str(int(time.time() * 1000))

    headers = {
        'Authorization': f'Bearer {token}',
        'urc': ref_code,
        'unique-reference-code': ref_code,
        'clientTimestamp': client_ts
    }
    files = {'file': open('invoice.pdf', 'rb')}
    data = {
        'path': 'invoices/2026/invoice-001.pdf',
        'metadata': json.dumps({'department': 'Finance', 'amount': 450.50})
    }
    res = requests.post('${baseUrl}/alexandria/upload', headers=headers, files=files, data=data)
    print(res.json())`,
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10 font-sans pb-24">
      {/* Header Banner */}
      <div className="glass-panel p-8 rounded-3xl border border-neutral-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center space-x-2 text-neutral-400 font-mono text-xs uppercase tracking-wider mb-2">
              <Terminal className="w-4 h-4 text-white" />
              <span>Programmatic Machine-to-Machine Integration</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Developer Documentation & API Guide
            </h1>
            <p className="text-neutral-400 text-sm mt-2 max-w-2xl leading-relaxed">
              Integrate Alexandria object storage directly into your custom backends, microservices, or Postman
              environments using OAuth2 Client Credentials and S3-compatible endpoints.
            </p>
          </div>

          <button
            onClick={downloadPostmanCollection}
            className="apple-press px-5 py-3 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold flex items-center space-x-2 transition shrink-0 self-start md:self-auto cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Postman Collection</span>
          </button>
        </div>
      </div>

      {/* Interactive API Host & Credentials Configurator */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-neutral-800 flex flex-col justify-between">
          <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-white" />
            <span>API Target Base URL</span>
          </label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="w-full px-3 py-2 bg-black border border-neutral-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-neutral-600"
          />
          <span className="text-[11px] text-neutral-500 mt-2">
            All code snippets below dynamically update with this endpoint.
          </span>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-neutral-800 flex flex-col justify-between">
          <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center space-x-2">
            <KeyRound className="w-4 h-4 text-white" />
            <span>Active Client ID</span>
          </label>
          {credentials.length > 0 ? (
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full px-3 py-2 bg-black border border-neutral-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-neutral-600"
            >
              {credentials.map((c) => (
                <option key={c.id} value={c.clientId}>
                  {c.name} ({c.clientId})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full px-3 py-2 bg-black border border-neutral-800 rounded-xl text-xs font-mono text-white focus:outline-none"
              placeholder="alex_live_..."
            />
          )}
          <span className="text-[11px] text-neutral-500 mt-2">
            Selected credential injected into code examples.
          </span>
        </div>
      </div>

      {/* Code Language Switcher */}
      <div className="flex items-center space-x-2 border-b border-neutral-800 pb-3">
        <span className="text-xs text-neutral-400 mr-2 font-medium">Select Code Flavor:</span>
        {(['curl', 'nodejs', 'python'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`apple-press px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
              activeTab === tab
                ? 'bg-white text-black'
                : 'bg-neutral-900 text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            {tab === 'curl' ? 'cURL (CLI & Postman)' : tab === 'nodejs' ? 'Node.js (Axios)' : 'Python (Requests)'}
          </button>
        ))}
      </div>

      {/* Mandatory Headers Banner */}
      <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
        <div className="flex items-center space-x-2 text-amber-400">
          <ShieldCheck className="w-5 h-5" />
          <h3 className="text-sm font-bold tracking-tight">Required Request Headers for All API Calls</h3>
        </div>
        <p className="text-xs text-neutral-300 leading-relaxed">
          Every HTTP request to the Alexandria API gateway must include three mandatory tracing headers. Incomplete or mismatched reference headers are rejected with <code className="text-amber-300 font-mono">400 Bad Request</code> before controller dispatch:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-black/80 border border-neutral-800/80">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono font-bold text-amber-300">urc</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">UUID-v4</span>
            </div>
            <p className="text-[11px] text-neutral-400">Unique reference code for request tracking and distributed correlation.</p>
          </div>
          <div className="p-3 rounded-xl bg-black/80 border border-neutral-800/80">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono font-bold text-amber-300">unique-reference-code</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">Matches urc</span>
            </div>
            <p className="text-[11px] text-neutral-400">Must be present and have the exact same UUID-v4 value as <code className="text-white">urc</code>.</p>
          </div>
          <div className="p-3 rounded-xl bg-black/80 border border-neutral-800/80">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono font-bold text-amber-300">clientTimestamp</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400">13-digit Unix ms</span>
            </div>
            <p className="text-[11px] text-neutral-400">Client epoch millisecond timestamp e.g. <code className="text-cyan-300">1710532800000</code>.</p>
          </div>
        </div>
      </div>

      {/* STEP 1: OAuth2 Authentication */}
      <div className="space-y-4">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-sm border border-emerald-500/20">
            1
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">OAuth2 Machine-to-Machine Token Exchange</h2>
            <p className="text-xs text-neutral-400">
              Exchange your machine Client ID and Client Secret for a high-security 30-minute storage Bearer token.
            </p>
          </div>
        </div>

        {/* Postman Visual Walkthrough */}
        <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-3">
          <div className="text-xs font-bold text-neutral-200 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-brand-400" />
            <span>How to execute in Postman:</span>
          </div>
          <ol className="text-xs text-neutral-400 space-y-1.5 list-decimal list-inside font-sans leading-relaxed">
            <li>Create a new request in Postman with method <code className="text-emerald-400 font-mono">POST</code>.</li>
            <li>URL: <code className="text-sky-300 font-mono">{baseUrl}/auth/token</code></li>
            <li>In the <strong>Headers</strong> tab, set <code className="text-amber-300 font-mono">Content-Type: application/json</code>.</li>
            <li>In the <strong>Body</strong> tab, select <strong>raw</strong> and <strong>JSON</strong>, then pass your <code className="text-white">clientId</code>, <code className="text-white">clientSecret</code>, and <code className="text-white">grantType: "client_credentials"</code>.</li>
            <li>Click <strong>Send</strong>. Copy the returned <code className="text-emerald-400 font-mono">accessToken</code> from the response for all subsequent requests.</li>
          </ol>
        </div>

        {/* Snippet */}
        <div className="relative group">
          <pre className="p-4 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-emerald-400 overflow-x-auto leading-relaxed">
            {activeTab === 'curl'
              ? curlSnippets.auth
              : activeTab === 'nodejs'
              ? nodeSnippets.auth
              : pythonSnippets.auth}
          </pre>
          <button
            onClick={() =>
              handleCopy(
                activeTab === 'curl'
                  ? curlSnippets.auth
                  : activeTab === 'nodejs'
                  ? nodeSnippets.auth
                  : pythonSnippets.auth,
                'auth'
              )
            }
            className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-medium flex items-center space-x-1.5 transition opacity-90 group-hover:opacity-100"
          >
            {copiedIndex === 'auth' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* STEP 2: Bucket Operations */}
      <div className="space-y-4 pt-4 border-t border-neutral-800/80">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-sm border border-blue-500/20">
            2
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Storage Bucket Management</h2>
            <p className="text-xs text-neutral-400">
              List and create multi-tenant buckets with custom metadata schemas and optional versioning.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-300 flex items-center space-x-2">
              <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono text-[10px]">GET</span>
              <span>List Accessible Buckets</span>
            </span>
            <div className="relative group">
              <pre className="p-3.5 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-neutral-300 overflow-x-auto">
                {curlSnippets.listBuckets}
              </pre>
              <button
                onClick={() => handleCopy(curlSnippets.listBuckets, 'listBuckets')}
                className="absolute top-2.5 right-2.5 p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white"
              >
                {copiedIndex === 'listBuckets' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-300 flex items-center space-x-2">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[10px]">POST</span>
              <span>Create Bucket with Schema</span>
            </span>
            <div className="relative group">
              <pre className="p-3.5 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-neutral-300 overflow-x-auto">
                {curlSnippets.createBucket}
              </pre>
              <button
                onClick={() => handleCopy(curlSnippets.createBucket, 'createBucket')}
                className="absolute top-2.5 right-2.5 p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white"
              >
                {copiedIndex === 'createBucket' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 3: Object Uploads with Metadata */}
      <div className="space-y-4 pt-4 border-t border-neutral-800/80">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold text-sm border border-amber-500/20">
            3
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Object Uploads with Metadata (Max 25MB)</h2>
            <p className="text-xs text-neutral-400">
              Upload files with logical virtual folder paths and JSON metadata. Supports both Multipart form-data and direct path PUT.
            </p>
          </div>
        </div>

        {/* Postman Upload Walkthrough */}
        <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-3">
          <div className="text-xs font-bold text-neutral-200 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>How to upload files via Postman:</span>
          </div>
          <ol className="text-xs text-neutral-400 space-y-1.5 list-decimal list-inside font-sans leading-relaxed">
            <li>Method: <code className="text-amber-400 font-mono">POST</code> | URL: <code className="text-sky-300 font-mono">{baseUrl}/alexandria/upload</code></li>
            <li>In the <strong>Authorization</strong> tab, select <strong>Bearer Token</strong> and paste your token.</li>
            <li>In the <strong>Body</strong> tab, select <strong>form-data</strong>:
              <ul className="pl-6 pt-1 space-y-1 list-disc">
                <li>Key: <code className="text-white">file</code> (change key dropdown from <em>Text</em> to <strong>File</strong>) &rarr; select file from disk.</li>
                <li>Key: <code className="text-white">path</code> &rarr; e.g. <code className="text-emerald-400">finance/2026/invoice.pdf</code></li>
                <li>Key: <code className="text-white">metadata</code> &rarr; e.g. <code className="text-amber-300">{'{"department":"Finance","amount":450.50}'}</code></li>
              </ul>
            </li>
            <li>Click <strong>Send</strong>. Alexandria stores the binary in Cloudflare R2 and indexes metadata in MongoDB.</li>
          </ol>
        </div>

        <div className="relative group">
          <pre className="p-4 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-emerald-400 overflow-x-auto leading-relaxed">
            {activeTab === 'curl'
              ? curlSnippets.uploadMultipart
              : activeTab === 'nodejs'
              ? nodeSnippets.upload
              : pythonSnippets.upload}
          </pre>
          <button
            onClick={() =>
              handleCopy(
                activeTab === 'curl'
                  ? curlSnippets.uploadMultipart
                  : activeTab === 'nodejs'
                  ? nodeSnippets.upload
                  : pythonSnippets.upload,
                'upload'
              )
            }
            className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-medium flex items-center space-x-1.5 transition opacity-90 group-hover:opacity-100"
          >
            {copiedIndex === 'upload' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* STEP 4: Object Downloads & Versioning */}
      <div className="space-y-4 pt-4 border-t border-neutral-800/80">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold text-sm border border-indigo-500/20">
            4
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Object Retrieval & Historical Versions</h2>
            <p className="text-xs text-neutral-400">
              Download the current active file, or stream any immutable historical version by its unique version ID.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-300 flex items-center space-x-2">
              <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono text-[10px]">GET</span>
              <span>Download Latest Object</span>
            </span>
            <div className="relative group">
              <pre className="p-3.5 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-neutral-300 overflow-x-auto">
                {curlSnippets.downloadLatest}
              </pre>
              <button
                onClick={() => handleCopy(curlSnippets.downloadLatest, 'downloadLatest')}
                className="absolute top-2.5 right-2.5 p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white"
              >
                {copiedIndex === 'downloadLatest' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-300 flex items-center space-x-2">
              <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 font-mono text-[10px]">GET</span>
              <span>Download Historical Version</span>
            </span>
            <div className="relative group">
              <pre className="p-3.5 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-neutral-300 overflow-x-auto">
                {curlSnippets.downloadVersion}
              </pre>
              <button
                onClick={() => handleCopy(curlSnippets.downloadVersion, 'downloadVersion')}
                className="absolute top-2.5 right-2.5 p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white"
              >
                {copiedIndex === 'downloadVersion' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 5: Metadata Search */}
      <div className="space-y-4 pt-4 border-t border-neutral-800/80">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold text-sm border border-rose-500/20">
            5
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Metadata Search & Query Engine</h2>
            <p className="text-xs text-neutral-400">
              Query objects by their custom key-value attributes using equality or advanced multi-condition filters.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-300 flex items-center space-x-2">
              <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono text-[10px]">GET</span>
              <span>Simple Query Param Search</span>
            </span>
            <div className="relative group">
              <pre className="p-3.5 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-neutral-300 overflow-x-auto">
                {curlSnippets.simpleSearch}
              </pre>
              <button
                onClick={() => handleCopy(curlSnippets.simpleSearch, 'simpleSearch')}
                className="absolute top-2.5 right-2.5 p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white"
              >
                {copiedIndex === 'simpleSearch' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-300 flex items-center space-x-2">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[10px]">POST</span>
              <span>Advanced Multi-Condition Search</span>
            </span>
            <div className="relative group">
              <pre className="p-3.5 rounded-xl bg-black border border-neutral-800 text-xs font-mono text-neutral-300 overflow-x-auto">
                {curlSnippets.advancedSearch}
              </pre>
              <button
                onClick={() => handleCopy(curlSnippets.advancedSearch, 'advancedSearch')}
                className="absolute top-2.5 right-2.5 p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white"
              >
                {copiedIndex === 'advancedSearch' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

