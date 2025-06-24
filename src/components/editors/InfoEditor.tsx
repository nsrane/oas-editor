import React from 'react';
import { OpenAPISpec } from '../../types/openapi';

interface InfoEditorProps {
  info: OpenAPISpec['info'];
  onUpdate: (info: Partial<OpenAPISpec['info']>) => void;
}

export const InfoEditor: React.FC<InfoEditorProps> = ({ info, onUpdate }) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">API Information</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
            Title *
          </label>
          <input
            type="text"
            id="title"
            value={info.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="My API"
            required
          />
        </div>

        <div>
          <label htmlFor="version" className="block text-sm font-medium text-gray-700 mb-1">
            Version *
          </label>
          <input
            type="text"
            id="version"
            value={info.version}
            onChange={(e) => onUpdate({ version: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="1.0.0"
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          id="description"
          value={info.description || ''}
          onChange={(e) => onUpdate({ description: e.target.value })}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="A description of your API"
        />
      </div>

      <div className="border-t pt-6">
        <h4 className="text-md font-medium text-gray-900 mb-4">Contact Information</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="contact-name" className="block text-sm font-medium text-gray-700 mb-1">
              Name
            </label>
            <input
              type="text"
              id="contact-name"
              value={info.contact?.name || ''}
              onChange={(e) => onUpdate({
                contact: { ...info.contact, name: e.target.value }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="API Team"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              id="contact-email"
              value={info.contact?.email || ''}
              onChange={(e) => onUpdate({
                contact: { ...info.contact, email: e.target.value }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="api@example.com"
            />
          </div>

          <div>
            <label htmlFor="contact-url" className="block text-sm font-medium text-gray-700 mb-1">
              URL
            </label>
            <input
              type="url"
              id="contact-url"
              value={info.contact?.url || ''}
              onChange={(e) => onUpdate({
                contact: { ...info.contact, url: e.target.value }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://example.com"
            />
          </div>
        </div>
      </div>

      <div className="border-t pt-6">
        <h4 className="text-md font-medium text-gray-900 mb-4">License</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="license-name" className="block text-sm font-medium text-gray-700 mb-1">
              License Name
            </label>
            <input
              type="text"
              id="license-name"
              value={info.license?.name || ''}
              onChange={(e) => onUpdate({
                license: { ...info.license, name: e.target.value }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="MIT"
            />
          </div>

          <div>
            <label htmlFor="license-url" className="block text-sm font-medium text-gray-700 mb-1">
              License URL
            </label>
            <input
              type="url"
              id="license-url"
              value={info.license?.url || ''}
              onChange={(e) => onUpdate({
                license: { ...info.license, url: e.target.value }
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://opensource.org/licenses/MIT"
            />
          </div>
        </div>
      </div>
    </div>
  );
};