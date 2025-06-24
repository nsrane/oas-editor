import React, { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { SchemaObject } from '../../types/openapi';

interface SchemaEditorProps {
  schema: SchemaObject;
  schemaName: string;
  onUpdate: (schema: SchemaObject) => void;
}

const SCHEMA_TYPES = ['string', 'number', 'integer', 'boolean', 'array', 'object'] as const;
const STRING_FORMATS = ['', 'date', 'date-time', 'email', 'uri', 'uuid'] as const;
const NUMBER_FORMATS = ['', 'float', 'double'] as const;
const INTEGER_FORMATS = ['', 'int32', 'int64'] as const;

export const SchemaEditor: React.FC<SchemaEditorProps> = ({
  schema,
  schemaName,
  onUpdate
}) => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['basic', 'properties']));

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const updateBasicInfo = (field: keyof SchemaObject, value: any) => {
    onUpdate({ ...schema, [field]: value });
  };

  const addProperty = () => {
    const newProperties = {
      ...schema.properties,
      newProperty: { type: 'string' as const }
    };
    onUpdate({ ...schema, properties: newProperties });
  };

  const updateProperty = (propertyName: string, property: SchemaObject) => {
    const newProperties = { ...schema.properties };
    newProperties[propertyName] = property;
    onUpdate({ ...schema, properties: newProperties });
  };

  const removeProperty = (propertyName: string) => {
    const newProperties = { ...schema.properties };
    delete newProperties[propertyName];
    
    const newRequired = schema.required?.filter(name => name !== propertyName);
    
    onUpdate({ 
      ...schema, 
      properties: newProperties,
      required: newRequired?.length ? newRequired : undefined
    });
  };

  const renameProperty = (oldName: string, newName: string) => {
    if (oldName === newName) return;
    
    const newProperties = { ...schema.properties };
    newProperties[newName] = newProperties[oldName];
    delete newProperties[oldName];
    
    const newRequired = schema.required?.map(name => 
      name === oldName ? newName : name
    );
    
    onUpdate({ 
      ...schema, 
      properties: newProperties,
      required: newRequired
    });
  };

  const toggleRequired = (propertyName: string, isRequired: boolean) => {
    let newRequired = [...(schema.required || [])];
    
    if (isRequired) {
      if (!newRequired.includes(propertyName)) {
        newRequired.push(propertyName);
      }
    } else {
      newRequired = newRequired.filter(name => name !== propertyName);
    }
    
    onUpdate({ 
      ...schema, 
      required: newRequired.length ? newRequired : undefined
    });
  };

  const getFormatOptions = (type: string) => {
    switch (type) {
      case 'string':
        return STRING_FORMATS;
      case 'number':
        return NUMBER_FORMATS;
      case 'integer':
        return INTEGER_FORMATS;
      default:
        return [''];
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Schema: {schemaName}</h3>
      </div>

      {/* Basic Information */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('basic')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <h4 className="font-medium text-gray-900">Basic Information</h4>
          {expandedSections.has('basic') ? (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          )}
        </button>

        {expandedSections.has('basic') && (
          <div className="px-4 pb-4 space-y-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <select
                  value={schema.type || 'object'}
                  onChange={(e) => updateBasicInfo('type', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {SCHEMA_TYPES.map(type => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {schema.type && schema.type !== 'object' && schema.type !== 'array' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Format
                  </label>
                  <select
                    value={schema.format || ''}
                    onChange={(e) => updateBasicInfo('format', e.target.value || undefined)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {getFormatOptions(schema.type).map(format => (
                      <option key={format} value={format}>
                        {format || 'None'}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={schema.description || ''}
                onChange={(e) => updateBasicInfo('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Schema description"
              />
            </div>
          </div>
        )}
      </div>

      {/* Properties (for object types) */}
      {(schema.type === 'object' || !schema.type) && (
        <div className="border border-gray-200 rounded-lg">
          <button
            onClick={() => toggleSection('properties')}
            className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center">
              <h4 className="font-medium text-gray-900">Properties</h4>
              <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
                {Object.keys(schema.properties || {}).length}
              </span>
            </div>
            <div className="flex items-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  addProperty();
                }}
                className="mr-2 p-1 hover:bg-gray-200 rounded transition-colors"
                title="Add Property"
              >
                <Plus className="w-4 h-4 text-gray-600" />
              </button>
              {expandedSections.has('properties') ? (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-500" />
              )}
            </div>
          </button>

          {expandedSections.has('properties') && (
            <div className="border-t border-gray-200">
              {schema.properties && Object.entries(schema.properties).map(([propertyName, property]) => (
                <div key={propertyName} className="p-4 border-b border-gray-100 last:border-b-0">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Property Name
                      </label>
                      <input
                        type="text"
                        value={propertyName}
                        onChange={(e) => renameProperty(propertyName, e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Type
                      </label>
                      <select
                        value={property.type || 'string'}
                        onChange={(e) => updateProperty(propertyName, { ...property, type: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {SCHEMA_TYPES.map(type => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Format
                      </label>
                      <select
                        value={property.format || ''}
                        onChange={(e) => updateProperty(propertyName, { 
                          ...property, 
                          format: e.target.value || undefined 
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={!property.type || property.type === 'object' || property.type === 'array'}
                      >
                        {getFormatOptions(property.type || 'string').map(format => (
                          <option key={format} value={format}>
                            {format || 'None'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-end">
                      <label className="flex items-center mr-4">
                        <input
                          type="checkbox"
                          checked={schema.required?.includes(propertyName) || false}
                          onChange={(e) => toggleRequired(propertyName, e.target.checked)}
                          className="mr-1"
                        />
                        <span className="text-sm text-gray-700">Required</span>
                      </label>
                      <button
                        onClick={() => removeProperty(propertyName)}
                        className="p-2 hover:bg-red-100 rounded transition-colors"
                        title="Remove Property"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={property.description || ''}
                      onChange={(e) => updateProperty(propertyName, { 
                        ...property, 
                        description: e.target.value 
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Property description"
                    />
                  </div>
                </div>
              ))}

              {(!schema.properties || Object.keys(schema.properties).length === 0) && (
                <div className="p-4 text-center text-gray-500">
                  No properties defined. Click the + button to add one.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Array Items (for array types) */}
      {schema.type === 'array' && (
        <div className="border border-gray-200 rounded-lg">
          <div className="p-4">
            <h4 className="font-medium text-gray-900 mb-4">Array Items</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Type
                </label>
                <select
                  value={schema.items?.type || 'string'}
                  onChange={(e) => updateBasicInfo('items', { 
                    ...schema.items, 
                    type: e.target.value as any 
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {SCHEMA_TYPES.map(type => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Format
                </label>
                <select
                  value={schema.items?.format || ''}
                  onChange={(e) => updateBasicInfo('items', { 
                    ...schema.items, 
                    format: e.target.value || undefined 
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={!schema.items?.type || schema.items.type === 'object' || schema.items.type === 'array'}
                >
                  {getFormatOptions(schema.items?.type || 'string').map(format => (
                    <option key={format} value={format}>
                      {format || 'None'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};