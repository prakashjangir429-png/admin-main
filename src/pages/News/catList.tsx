// CategoriesList.tsx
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
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import api from '../../axiosInstance';
import CategoryEditor, { Category } from './CateEditor';

type ViewMode = 'grid' | 'table';
type Order = 'asc' | 'desc';
type OrderBy = 'name' | 'order' | 'createdAt' | 'updatedAt';

const CategoriesList: React.FC = () => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [openEditor, setOpenEditor] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    // Table/Grid state
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(12);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState<string>('all');
    const [navbarFilter, setNavbarFilter] = useState<string>('all');
    const [dropdownFilter, setDropdownFilter] = useState<string>('all');
    const [order, setOrder] = useState<Order>('asc');
    const [orderBy, setOrderBy] = useState<OrderBy>('order');

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            setLoading(true);
            const response = await api.get('/categories');
            setCategories(response.data.data || []);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to load categories');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        const result = await Swal.fire({
            title: 'Delete Category?',
            text: 'This action cannot be undone. Associated content may be affected.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!',
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/categories/${id}`);
                toast.success('Category deleted successfully');
                loadCategories();
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Failed to delete category');
            }
        }
    };

    const handleToggleActive = async (category: Category) => {
        try {
            await api.patch(`/categories/${category._id}/status`);
            toast.success(`Category ${category.isActive ? 'deactivated' : 'activated'} successfully`);
            loadCategories();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to toggle category status');
        }
    };

    // Filtering and sorting
    const filteredCategories = categories
        .filter(category => {
            const matchesSearch = searchTerm === '' ||
                category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                category.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
                category.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                category.hiName?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesActive = activeFilter === 'all' ||
                (activeFilter === 'active' && category.isActive) ||
                (activeFilter === 'inactive' && !category.isActive);

            const matchesNavbar = navbarFilter === 'all' ||
                (navbarFilter === 'navbar' && category.isNavbar) ||
                (navbarFilter === 'noNavbar' && !category.isNavbar);

            const matchesDropdown = dropdownFilter === 'all' ||
                (dropdownFilter === 'dropdown' && category.hasDropdown) ||
                (dropdownFilter === 'noDropdown' && !category.hasDropdown);

            return matchesSearch && matchesActive && matchesNavbar && matchesDropdown;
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

    const paginatedCategories = filteredCategories.slice(
        page * rowsPerPage,
        page * rowsPerPage + rowsPerPage
    );

    // Grid View Component
    const GridView = () => (
        <Grid container spacing={3}>
            {paginatedCategories.map((category, index) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={category._id}>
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
                                position: 'relative',
                                '&:hover': {
                                    transform: 'translateY(-4px)',
                                    boxShadow: '0 12px 24px -12px rgba(0,0,0,0.2)',
                                },
                            }}
                        >
                            {/* Color bar */}
                            <Box
                                sx={{
                                    height: '4px',
                                    backgroundColor: category.color || '#6366f1',
                                    borderTopLeftRadius: 'inherit',
                                    borderTopRightRadius: 'inherit',
                                }}
                            />

                            <CardContent sx={{ flex: 1 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                    {category.icon && (
                                        <Typography variant="h5" component="span">
                                            {category.icon}
                                        </Typography>
                                    )}
                                    <Box sx={{ flex: 1 }}>
                                        <Typography variant="h6" sx={{ fontSize: '16px', fontWeight: 600 }}>
                                            {category.name}
                                        </Typography>
                                        {category.hiName && (
                                            <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                                {category.hiName}
                                            </Typography>
                                        )}
                                    </Box>
                                </Box>

                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                                    <Chip
                                        label={category.isActive ? 'Active' : 'Inactive'}
                                        size="small"
                                        color={category.isActive ? 'success' : 'default'}
                                    />
                                    {category.isNavbar && (
                                        <Chip label="Navbar" size="small" color="primary" variant="outlined" />
                                    )}
                                    {category.hasDropdown && (
                                        <Chip label="Dropdown" size="small" color="secondary" variant="outlined" />
                                    )}
                                </Box>

                                <Typography variant="body2" sx={{ color: '#6b7280', fontSize: '13px' }}>
                                    Slug: {category.slug}
                                </Typography>
                                {category.description && (
                                    <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '12px', mt: 1 }}>
                                        {category.description}
                                    </Typography>
                                )}
                            </CardContent>

                            <Box sx={{ p: 2, pt: 0, display: 'flex', gap: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
                                <Typography variant="body2" sx={{ color: '#9ca3af', fontSize: '11px', mr: 'auto' }}>
                                    Order: {category.order}
                                </Typography>
                                <Tooltip title={category.isActive ? 'Deactivate' : 'Activate'}>
                                    <IconButton
                                        size="small"
                                        onClick={() => handleToggleActive(category)}
                                        color={category.isActive ? 'success' : 'default'}
                                    >
                                        {category.isActive ? <ToggleOnIcon fontSize="small" /> : <ToggleOffIcon fontSize="small" />}
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title="Edit">
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setEditingCategory(category);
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
                                        onClick={() => handleDelete(category._id!)}
                                        sx={{ color: '#ef4444' }}
                                    >
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </Box>
                        </Card>
                    </motion.div>
                </Grid>
            ))}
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
                        <TableCell>Features</TableCell>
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
                    {paginatedCategories.map((category) => (
                        <TableRow key={category._id} hover>
                            <TableCell>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    {category.icon && <span>{category.icon}</span>}
                                    <Box
                                        sx={{
                                            width: '12px',
                                            height: '12px',
                                            borderRadius: '50%',
                                            backgroundColor: category.color || '#6366f1',
                                            display: 'inline-block',
                                        }}
                                    />
                                    <strong>{category.name}</strong>
                                </Box>
                            </TableCell>
                            <TableCell>
                                <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                    {category.slug}
                                </Typography>
                            </TableCell>
                            <TableCell>{category.hiName || '-'}</TableCell>
                            <TableCell>{category.order}</TableCell>
                            <TableCell>
                                <Chip
                                    label={category.isActive ? 'Active' : 'Inactive'}
                                    size="small"
                                    color={category.isActive ? 'success' : 'default'}
                                    onClick={() => handleToggleActive(category)}
                                />
                            </TableCell>
                            <TableCell>
                                <Box sx={{ display: 'flex', gap: 0.5 }}>
                                    {category.isNavbar && (
                                        <Chip label="Nav" size="small" variant="outlined" />
                                    )}
                                    {category.hasDropdown && (
                                        <Chip label="Drop" size="small" variant="outlined" />
                                    )}
                                </Box>
                            </TableCell>
                            <TableCell>
                                {new Date(category.updatedAt || '').toLocaleDateString()}
                            </TableCell>
                            <TableCell align="right">
                                <Tooltip title="Edit">
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setEditingCategory(category);
                                            setOpenEditor(true);
                                        }}
                                    >
                                        <EditIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete">
                                    <IconButton
                                        size="small"
                                        onClick={() => handleDelete(category._id!)}
                                        sx={{ color: '#ef4444' }}
                                    >
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );

    return (
        <div>
            {/* Filters and Actions */}
            <Paper sx={{ p: 2, mb: 3, borderRadius: '12px' }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, md: 4 }} >
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Search categories..."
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
                    <Grid size={{ xs: 6, md: 2 }}>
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
                    <Grid size={{ xs: 6, md: 2 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Navbar</InputLabel>
                            <Select
                                value={navbarFilter}
                                onChange={(e) => setNavbarFilter(e.target.value)}
                                label="Navbar"
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="navbar">In Navbar</MenuItem>
                                <MenuItem value="noNavbar">Not in Navbar</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid size={{ xs: 6, md: 2 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Dropdown</InputLabel>
                            <Select
                                value={dropdownFilter}
                                onChange={(e) => setDropdownFilter(e.target.value)}
                                label="Dropdown"
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="dropdown">Has Dropdown</MenuItem>
                                <MenuItem value="noDropdown">No Dropdown</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid size={{ xs: 6, md: 2 }} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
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
                                setEditingCategory(null);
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
                            Add
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {/* Content */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
                    <CircularProgress />
                </Box>
            ) : filteredCategories.length === 0 ? (
                <Paper sx={{ p: 8, textAlign: 'center', borderRadius: '16px' }}>
                    <Typography variant="h6" sx={{ color: '#6b7280', mb: 1 }}>
                        No categories found
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#9ca3af', mb: 2 }}>
                        {searchTerm || activeFilter !== 'all'
                            ? 'Try adjusting your filters'
                            : 'Create your first category to get started'}
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => {
                            setEditingCategory(null);
                            setOpenEditor(true);
                        }}
                        sx={{
                            backgroundColor: '#6366f1',
                            '&:hover': { backgroundColor: '#4f46e5' },
                            textTransform: 'none',
                        }}
                    >
                        Create Category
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
                    {filteredCategories.length > rowsPerPage && (
                        <TablePagination
                            component="div"
                            count={filteredCategories.length}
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

            {/* Category Editor Dialog */}
            <CategoryEditor
                open={openEditor}
                onClose={() => setOpenEditor(false)}
                category={editingCategory}
                onSave={loadCategories}
            />
        </div>
    );
};

export default CategoriesList;