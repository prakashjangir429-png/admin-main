// components/PageContentEditor/RepeaterSection.tsx
import React, { useCallback } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  IconButton,
  Collapse,
} from '@mui/material';
import {
  Add as AddIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  DragIndicator as DragIndicatorIcon,
} from '@mui/icons-material';
import { DynamicField } from './DynamicField';
import { Reorder, useDragControls } from 'framer-motion';

interface RepeaterSectionProps {
  sectionKey: string;
  sectionLabel: string;
  fields: any;
  items: any[];
  onChange: (items: any[]) => void;
  errors?: Record<string, Record<string, string>>;
  disabled?: boolean;
}

export const RepeaterSection: React.FC<RepeaterSectionProps> = ({
  sectionKey,
  sectionLabel,
  fields,
  items = [],
  onChange,
  errors = {},
  disabled = false,
}) => {
  const [expandedItems, setExpandedItems] = React.useState<Record<number, boolean>>({});
  const dragControls = useDragControls();

  const toggleExpand = (index: number) => {
    setExpandedItems(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const addItem = () => {
    const newItem = fields.reduce((acc, field) => {
      if (field.type === 'repeater') {
        acc[field.name] = [];
      } else {
        acc[field.name] = field.type === 'checkbox' ? false : '';
      }
      return acc;
    }, {} as Record<string, any>);
    
    onChange([...items, newItem]);
    setExpandedItems(prev => ({ ...prev, [items.length]: true }));
  };

  const updateItem = (index: number, fieldName: string, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [fieldName]: value };
    onChange(newItems);
  };

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    onChange(newItems);
    
    // Update expanded state
    setExpandedItems(prev => {
      const newExpanded = { ...prev };
      delete newExpanded[index];
      // Re-index remaining items
      const reindexed: Record<number, boolean> = {};
      Object.keys(newExpanded).forEach(key => {
        const numKey = parseInt(key);
        if (numKey > index) {
          reindexed[numKey - 1] = newExpanded[numKey];
        } else {
          reindexed[numKey] = newExpanded[numKey];
        }
      });
      return reindexed;
    });
  };

  const handleReorder = (newOrder: any[]) => {
    onChange(newOrder);
  };

  return (
    <Paper 
      elevation={0} 
      sx={{ 
        border: '1px solid', 
        borderColor: 'divider', 
        borderRadius: 2, 
        p: 2, 
        mb: 3 
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" fontWeight={600}>
          {sectionLabel}
        </Typography>
        {!disabled && (
          <Button
            startIcon={<AddIcon />}
            onClick={addItem}
            size="small"
            variant="outlined"
          >
            Add Item
          </Button>
        )}
      </Box>

      <Reorder.Group 
        axis="y" 
        values={items} 
        onReorder={handleReorder}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        {items.map((item, index) => (
          <Reorder.Item 
            key={index} 
            value={item}
            dragListener={false}
            dragControls={dragControls}
          >
            <Paper 
              variant="outlined" 
              sx={{ 
                borderRadius: 2, 
                overflow: 'hidden',
                bgcolor: 'background.paper'
              }}
            >
              {/* Header */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  p: 1.5,
                  bgcolor: 'action.hover',
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  cursor: 'grab'
                }}
                onMouseDown={(e) => dragControls.start(e)}
              >
                <DragIndicatorIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                <Typography variant="subtitle2" fontWeight={500} sx={{ flex: 1 }}>
                  {item.Heading || item.title || item.name || `Item ${index + 1}`}
                </Typography>
                <IconButton 
                  size="small" 
                  onClick={() => toggleExpand(index)}
                  disabled={disabled}
                >
                  {expandedItems[index] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                </IconButton>
                {!disabled && (
                  <IconButton 
                    size="small" 
                    onClick={() => removeItem(index)}
                    color="error"
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                )}
              </Box>

              {/* Fields */}
              <Collapse in={expandedItems[index]}>
                <Box sx={{ p: 2 }}>
                  {fields.map((field) => (
                    <DynamicField
                      key={field.name}
                      field={field}
                      value={item[field.name]}
                      onChange={(fieldName, value) => updateItem(index, fieldName, value)}
                      isRepeaterItem
                      errors={errors[index]?.[field.name] ? { [field.name]: errors[index][field.name] } : {}}
                      disabled={disabled}
                    />
                  ))}
                </Box>
              </Collapse>
            </Paper>
          </Reorder.Item>
        ))}
      </Reorder.Group>

      {items.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 3, color: 'text.secondary' }}>
          <Typography variant="body2">No items added yet. Click "Add Item" to get started.</Typography>
        </Box>
      )}
    </Paper>
  );
};