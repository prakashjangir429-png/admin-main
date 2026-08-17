// SubCategoriesList.tsx
import React, { useState, useEffect } from 'react';
import {
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    TextField,
    Button,
    IconButton,
    Tooltip,
    Chip,
    CircularProgress,
    InputAdornment,
    TableSortLabel,
    Card,
    CardContent,
    Grid,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Box,
    Typography,
    Avatar,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
    ToggleOn as ToggleOnIcon,
    ToggleOff as ToggleOffIcon,
    Dashboard as DashboardIcon,
    ViewList as ViewListIcon,
    Category as CategoryIcon,
    FilterList as FilterListIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import api from '../../axiosInstance';
import { SubCategoryEditor ,SubCategory } from './CateEditor';

type ViewMode = 'grid' | 'table';
type Order = 'asc' | 'desc';
type OrderBy = 'name' | 'order' | 'createdAt' | 'updatedAt';

interface CategoryFilter {
    _id: string;
    name: string;
    hiName?: string;
    color?: string;
}

const SubCategoriesList: React.FC = () => {
    const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [openEditor, setOpenEditor] = useState(false);
    const [editingSubCategory, setEditingSubCategory] = useState<SubCategory | null>(null);

    // Table/Grid state
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(12);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [activeFilter, setActiveFilter] = useState<string>('all');
    const [order, setOrder] = useState<Order>('asc');
    const [orderBy, setOrderBy] = useState<OrderBy>('order');

    // Categories for filter dropdown
    const [categories, setCategories] = useState<CategoryFilter[]>([]);

    useEffect(() => {
        loadSubCategories();
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            const response = await api.get('/categories?isActive=true&limit=100');
            setCategories(response.data.data || []);
        } catch (error) {
            console.error('Failed to load categories for filter', error);
        }
    };

    const loadSubCategories = async () => {
        try {
            setLoading(true);
            const response = await api.get('/categories/sub?limit=100');
            setSubCategories(response.data.data || []);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to load subcategories');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        const result = await Swal.fire({
            title: 'Delete SubCategory?',
            text: 'This action cannot be undone. Associated content may be affected.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!',
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/categories/sub/${id}`);
                toast.success('SubCategory deleted successfully');
                loadSubCategories();
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Failed to delete subcategory');
            }
        }
    };

    const handleToggleActive = async (subCategory: SubCategory) => {
        try {
            await api.patch(`/categories/sub/${subCategory._id}/status`);
            toast.success(`SubCategory ${subCategory.isActive ? 'deactivated' : 'activated'} successfully`);
            loadSubCategories();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to toggle status');
        }
    };

    // Filtering and sorting
    const filteredSubCategories = subCategories
        .filter(subCategory => {
            const matchesSearch = searchTerm === '' || 
                subCategory.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                subCategory.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
                subCategory.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                subCategory.hiName?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesActive = activeFilter === 'all' ||
                (activeFilter === 'active' && subCategory.isActive) ||
                (activeFilter === 'inactive' && !subCategory.isActive);

            const categoryId = typeof subCategory.category === 'object' 
                ? subCategory?.category?._id 
                : subCategory?.category;

            const matchesCategory = categoryFilter === 'all' || categoryId === categoryFilter;

            return matchesSearch && matchesActive && matchesCategory;
        })
        .sort((a, b) => {
            const multiplier = order === 'asc' ? 1 : -1;
            
            switch (orderBy) {
                case 'name':
                    return multiplier * a.name.localeCompare(b.name);
                case 'order':
                    return multiplier * ((a.order || 0) - (b.order || 0));
                case 'createdAt':
                    return multiplier * (new Date(a.createdAt || '').getTime() - new Date(b.createdAt || '').getTime());
                case 'updatedAt':
                    return multiplier * (new Date(a.updatedAt || '').getTime() - new Date(b.updatedAt || '').getTime());
                default:
                    return 0;
            }
        });

    const paginatedSubCategories = filteredSubCategories.slice(
        page * rowsPerPage,
        page * rowsPerPage + rowsPerPage
    );

    const getCategoryInfo = (category: any) => {
        if (typeof category === 'object' && category !== null) {
            return category;
        }
        return null;
    };

    // Grid View Component
    const GridView = () => (
        <Grid container spacing={3}>
            {paginatedSubCategories.map((subCategory, index) => {
                const categoryInfo = getCategoryInfo(subCategory.category);
                
                return (
                    <Grid size={{ xs:12, md:4 , lg:2 }}  key={subCategory._id}>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                        >
                            <Card
                                sx={{
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        transform: 'translateY(-4px)',
                                        boxShadow: '0 12px 24px -12px rgba(0,0,0,0.2)',
                                    },
                                }}
                            >
                                {/* Parent Category Bar */}
                                {categoryInfo && (
                                    <Box
                                        sx={{
                                            px: 2,
                                            py: 1,
                                            backgroundColor: categoryInfo.color 
                                                ? `${categoryInfo.color}15` 
                                                : '#f3f4f6',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                width: 8,
                                                height: 8,
                                                borderRadius: '50%',
                                                backgroundColor: categoryInfo.color || '#6366f1',
                                            }}
                                        />
                                        <Typography variant="caption" sx={{ color: '#6b7280', fontWeight: 500 }}>
                                            {categoryInfo.name}
                                            {categoryInfo.hiName && ` (${categoryInfo.hiName})`}
                                        </Typography>
                                    </Box>
                                )}

                                <CardContent sx={{ flex: 1 }}>
                                    <Box sx={{ mb: 2 }}>
                                        <Typography variant="h6" sx={{ fontSize: '16px', fontWeight: 600, mb: 0.5 }}>
                                            {subCategory.name}
                                        </Typography>
                                        {subCategory.hiName && (
                                            <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                                {subCategory.hiName}
                                            </Typography>
                                        )}
                                    </Box>

                                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                                        <Chip
                                            label={subCategory.isActive ? 'Active' : 'Inactive'}
                                            size="small"
                                            color={subCategory.isActive ? 'success' : 'default'}
                                        />
                                    </Box>

                                    <Typography variant="body2" sx={{ color: '#6b7280', fontSize: '13px' }}>
                                        Slug: {subCategory.slug}
                                    </Typography>
                                    
                                    {subCategory.description && (
                                        <Typography 
                                            variant="body2" 
                                            sx={{ 
                                                color: '#9ca3af', 
                                                fontSize: '12px', 
                                                mt: 1,
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical',
                                            }}
                                        >
                                            {subCategory.description}
                                        </Typography>
                                    )}
                                </CardContent>

                                <Box sx={{ p: 2, pt: 0, display: 'flex', gap: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
                                    <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '11px', mr: 'auto' }}>
                                        Order: {subCategory.order}
                                    </Typography>
                                    <Tooltip title={subCategory.isActive ? 'Deactivate' : 'Activate'}>
                                        <IconButton 
                                            size="small" 
                                            onClick={() => handleToggleActive(subCategory)}
                                            color={subCategory.isActive ? 'success' : 'default'}
                                        >
                                            {subCategory.isActive ? <ToggleOnIcon fontSize="small" /> : <ToggleOffIcon fontSize="small" />}
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Edit">
                                        <IconButton
                                            size="small"
                                            onClick={() => {
                                                setEditingSubCategory(subCategory);
                                                setOpenEditor(true);
                                            }}
                                            sx={{ color: '#6366f1' }}
                                        >
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete">
                                        <IconButton
                                            size="small"
                                            onClick={() => handleDelete(subCategory._id!)}
                                            sx={{ color: '#ef4444' }}
                                        >
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </Card>
                        </motion.div>
                    </Grid>
                );
            })}
        </Grid>
    );

    // Table View Component
    const TableView = () => (
        <TableContainer component={Paper} sx={{ borderRadius: '16px' }}>
            <Table>
                <TableHead>
                    <TableRow sx={{ backgroundColor: '#f9fafb' }}>
                        <TableCell>
                            <TableSortLabel
                                active={orderBy === 'name'}
                                direction={orderBy === 'name' ? order : 'asc'}
                                onClick={() => {
                                    setOrder(orderBy === 'name' && order === 'asc' ? 'desc' : 'asc');
                                    setOrderBy('name');
                                }}
                            >
                                Name
                            </TableSortLabel>
                        </TableCell>
                        <TableCell>Slug</TableCell>
                        <TableCell>Hindi Name</TableCell>
                        <TableCell>Parent Category</TableCell>
                        <TableCell>
                            <TableSortLabel
                                active={orderBy === 'order'}
                                direction={orderBy === 'order' ? order : 'asc'}
                                onClick={() => {
                                    setOrder(orderBy === 'order' && order === 'asc' ? 'desc' : 'asc');
                                    setOrderBy('order');
                                }}
                            >
                                Order
                            </TableSortLabel>
                        </TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>
                            <TableSortLabel
                                active={orderBy === 'updatedAt'}
                                direction={orderBy === 'updatedAt' ? order : 'asc'}
                                onClick={() => {
                                    setOrder(orderBy === 'updatedAt' && order === 'asc' ? 'desc' : 'asc');
                                    setOrderBy('updatedAt');
                                }}
                            >
                                Last Updated
                            </TableSortLabel>
                        </TableCell>
                        <TableCell align="right">Actions</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {paginatedSubCategories.map((subCategory) => {
                        const categoryInfo = getCategoryInfo(subCategory.category);
                        
                        return (
                            <TableRow key={subCategory._id} hover>
                                <TableCell>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <strong>{subCategory.name}</strong>
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                        {subCategory.slug}
                                    </Typography>
                                </TableCell>
                                <TableCell>{subCategory.hiName || '-'}</TableCell>
                                <TableCell>
                                    {categoryInfo ? (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            {categoryInfo.color && (
                                                <Box
                                                    sx={{
                                                        width: 10,
                                                        height: 10,
                                                        borderRadius: '50%',
                                                        backgroundColor: categoryInfo.color,
                                                        display: 'inline-block',
                                                    }}
                                                />
                                            )}
                                            <Typography variant="body2">
                                                {categoryInfo.name}
                                            </Typography>
                                        </Box>
                                    ) : (
                                        <Chip label="No Category" size="small" color="default" />
                                    )}
                                </TableCell>
                                <TableCell>{subCategory.order}</TableCell>
                                <TableCell>
                                    <Chip
                                        label={subCategory.isActive ? 'Active' : 'Inactive'}
                                        size="small"
                                        color={subCategory.isActive ? 'success' : 'default'}
                                        onClick={() => handleToggleActive(subCategory)}
                                        sx={{ cursor: 'pointer' }}
                                    />
                                </TableCell>
                                <TableCell>
                                    {new Date(subCategory.updatedAt || '').toLocaleDateString()}
                                </TableCell>
                                <TableCell align="right">
                                    <Tooltip title="Edit">
                                        <IconButton
                                            size="small"
                                            onClick={() => {
                                                setEditingSubCategory(subCategory);
                                                setOpenEditor(true);
                                            }}
                                        >
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete">
                                        <IconButton
                                            size="small"
                                            onClick={() => handleDelete(subCategory._id!)}
                                            sx={{ color: '#ef4444' }}
                                        >
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </TableContainer>
    );

    return (
        <div>
            {/* Filters and Actions */}
            <Paper sx={{ p: 2, mb: 3, borderRadius: '12px' }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} md={3}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Search subcategories..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon />
                                    </InputAdornment>
                                ),
                            }}
                        />
                    </Grid>
                    <Grid item xs={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Category</InputLabel>
                            <Select
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                label="Category"
                            >
                                <MenuItem value="all">All Categories</MenuItem>
                                {categories.map((cat) => (
                                    <MenuItem key={cat._id} value={cat._id}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            {cat.color && (
                                                <Box
                                                    sx={{
                                                        width: 8,
                                                        height: 8,
                                                        borderRadius: '50%',
                                                        backgroundColor: cat.color,
                                                    }}
                                                />
                                            )}
                                            {cat.name}
                                        </Box>
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={activeFilter}
                                onChange={(e) => setActiveFilter(e.target.value)}
                                label="Status"
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="active">Active</MenuItem>
                                <MenuItem value="inactive">Inactive</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Sort By</InputLabel>
                            <Select
                                value={orderBy}
                                onChange={(e) => setOrderBy(e.target.value as OrderBy)}
                                label="Sort By"
                            >
                                <MenuItem value="order">Order</MenuItem>
                                <MenuItem value="name">Name</MenuItem>
                                <MenuItem value="createdAt">Created Date</MenuItem>
                                <MenuItem value="updatedAt">Updated Date</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={3} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                        <Tooltip title="Grid View">
                            <IconButton
                                onClick={() => setViewMode('grid')}
                                color={viewMode === 'grid' ? 'primary' : 'default'}
                            >
                                <DashboardIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Table View">
                            <IconButton
                                onClick={() => setViewMode('table')}
                                color={viewMode === 'table' ? 'primary' : 'default'}
                            >
                                <ViewListIcon />
                            </IconButton>
                        </Tooltip>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => {
                                setEditingSubCategory(null);
                                setOpenEditor(true);
                            }}
                            sx={{
                                backgroundColor: '#6366f1',
                                '&:hover': { backgroundColor: '#4f46e5' },
                                borderRadius: '12px',
                                textTransform: 'none',
                                px: 3,
                                ml: 1,
                            }}
                        >
                            Add SubCategory
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {/* Content */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
                    <CircularProgress />
                </Box>
            ) : filteredSubCategories.length === 0 ? (
                <Paper sx={{ p: 8, textAlign: 'center', borderRadius: '16px' }}>
                    <CategoryIcon sx={{ fontSize: 64, color: '#d1d5db', mb: 2 }} />
                    <Typography variant="h6" sx={{ color: '#6b7280', mb: 1 }}>
                        No subcategories found
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#9ca3af', mb: 2 }}>
                        {searchTerm || categoryFilter !== 'all' || activeFilter !== 'all'
                            ? 'Try adjusting your filters'
                            : 'Create your first subcategory to get started'}
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => {
                            setEditingSubCategory(null);
                            setOpenEditor(true);
                        }}
                        sx={{
                            backgroundColor: '#6366f1',
                            '&:hover': { backgroundColor: '#4f46e5' },
                            textTransform: 'none',
                        }}
                    >
                        Create SubCategory
                    </Button>
                </Paper>
            ) : (
                <>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={viewMode}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.2 }}
                        >
                            {viewMode === 'grid' ? <GridView /> : <TableView />}
                        </motion.div>
                    </AnimatePresence>

                    {/* Pagination */}
                    {filteredSubCategories.length > rowsPerPage && (
                        <TablePagination
                            component="div"
                            count={filteredSubCategories.length}
                            page={page}
                            onPageChange={(_, newPage) => setPage(newPage)}
                            rowsPerPage={rowsPerPage}
                            onRowsPerPageChange={(e) => {
                                setRowsPerPage(parseInt(e.target.value, 10));
                                setPage(0);
                            }}
                            rowsPerPageOptions={[12, 24, 36]}
                            sx={{ mt: 2 }}
                        />
                    )}
                </>
            )}

            {/* SubCategory Editor Dialog */}
            <SubCategoryEditor
                open={openEditor}
                onClose={() => setOpenEditor(false)}
                subCategory={editingSubCategory}
                onSave={loadSubCategories}
            />
        </div>
    );
};

export default SubCategoriesList;