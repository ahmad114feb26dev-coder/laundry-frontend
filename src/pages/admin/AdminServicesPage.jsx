import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  createServiceApi,
  deleteServiceApi,
  getAdminServicesApi,
  updateServiceApi,
  updateServiceStatusApi,
  uploadServiceImageApi,
} from '../../api/service.api';
import { serviceFormSchema } from '../../utils/validation';
import {
  formatPkrPerPiece,
  getDefaultServiceImage,
  getServiceImage,
  PRESET_SERVICE_IMAGES,
  SERVICE_CATEGORY_BADGE_COLORS,
  SERVICE_CATEGORY_LABELS,
  SERVICE_CATEGORY_OPTIONS,
  SERVICE_TYPE_BADGE_COLORS,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPE_OPTIONS,
} from '../../utils/services';
import { getErrorMessage } from '../../utils/error';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import StatCard from '../../components/StatCard';
import Badge, { StatusBadge } from '../../components/Badge';
import styles from './AdminServicesPage.module.css';

const PAGE_LIMIT = 10;

function readFileAsOptimizedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file'));
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (typeof rawDataUrl !== 'string') {
        reject(new Error('Invalid image file'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        const maxWidth = 1200;
        const maxHeight = 900;
        let { width, height } = img;
        const needsResize = width > maxWidth || height > maxHeight || file.size > 900 * 1024;
        if (!needsResize) {
          resolve(rawDataUrl);
          return;
        }
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.86));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function AdminServicesSkeleton() {
  return (
    <div className={styles.skeletonlist} aria-label="Loading services">
      {[1, 2, 3, 4].map((row) => (
        <Card key={row} className={styles.skeletoncard}>
          <div className={styles.skeletonrow}>
            <div className={styles.skeletoninfo}>
              <div className={styles.skeletonbar} />
              <div className={styles.skeletonpills}>
                <div className={styles.skeletonpill} />
                <div className={styles.skeletonpill} />
              </div>
            </div>
            <div className={styles.skeletonprice} />
          </div>
        </Card>
      ))}
    </div>
  );
}

export default function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
  const [stats, setStats] = useState({ totalServices: 0, activeCount: 0, inactiveCount: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  const [togglingId, setTogglingId] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      itemName: '',
      serviceType: 'wash_and_iron',
      category: 'men',
      pricePerPiece: '',
      imageUrl: '',
      isActive: true,
    },
  });

  const watchedItemName = watch('itemName');
  const watchedCategory = watch('category');
  const watchedImageUrl = watch('imageUrl');
  const previewImageUrl =
    String(watchedImageUrl || '').trim() ||
    getDefaultServiceImage({ itemName: watchedItemName, category: watchedCategory });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const response = await getAdminServicesApi({
        search: debouncedSearch,
        serviceType: serviceTypeFilter,
        category: categoryFilter,
        status: statusFilter,
        page,
        limit: PAGE_LIMIT,
      });
      setServices(response.data?.services || []);
      setPagination(
        response.data?.pagination || { total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 }
      );
      setStats(response.data?.stats || { totalServices: 0, activeCount: 0, inactiveCount: 0 });
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to load services');
      setFetchError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, serviceTypeFilter, categoryFilter, statusFilter, page]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  function openAddModal() {
    setEditingService(null);
    reset({
      itemName: '',
      serviceType: 'wash_and_iron',
      category: 'men',
      pricePerPiece: '',
      imageUrl: '',
      isActive: true,
    });
    setFormModalOpen(true);
  }

  function openEditModal(service) {
    setEditingService(service);
    reset({
      itemName: service.itemName,
      serviceType: service.serviceType,
      category: service.category,
      pricePerPiece: String(service.pricePerPiece),
      imageUrl: service.imageUrl || '',
      isActive: Boolean(service.isActive),
    });
    setFormModalOpen(true);
  }

  function closeFormModal() {
    if (isSubmitting || uploadingImage) return;
    setFormModalOpen(false);
    setEditingService(null);
  }

  async function handleImageFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please select a JPG, PNG, or WebP image');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image file is too large (max 10 MB)');
      return;
    }

    setUploadingImage(true);
    try {
      const optimizedDataUrl = await readFileAsOptimizedDataUrl(file);
      const response = await uploadServiceImageApi(optimizedDataUrl);
      const uploadedUrl = response.data?.imageUrl || '';
      if (!uploadedUrl) {
        throw new Error('Server did not return an image URL');
      }
      setValue('imageUrl', uploadedUrl, { shouldValidate: true, shouldDirty: true });
      toast.success('Product image uploaded');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload image'));
    } finally {
      setUploadingImage(false);
    }
  }

  async function onSubmitServiceForm(values) {
    const payload = {
      itemName: values.itemName,
      serviceType: values.serviceType,
      category: values.category,
      pricePerPiece: values.pricePerPiece,
      imageUrl: values.imageUrl || '',
      isActive: Boolean(values.isActive),
    };

    try {
      if (editingService) {
        await updateServiceApi(editingService._id, payload);
        toast.success(`Updated "${payload.itemName}" successfully`);
      } else {
        await createServiceApi(payload);
        toast.success(`Added "${payload.itemName}" to Rate List`);
      }
      setFormModalOpen(false);
      setEditingService(null);
      await fetchServices();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not save service'));
    }
  }

  async function handleToggleStatus(service) {
    const nextActive = !service.isActive;
    setTogglingId(service._id);
    try {
      const response = await updateServiceStatusApi(service._id, nextActive);
      const updated = response.data?.service;
      setServices((prev) =>
        prev.map((item) =>
          item._id === service._id ? updated || { ...item, isActive: nextActive } : item
        )
      );
      setStats((prev) => ({
        ...prev,
        activeCount: prev.activeCount + (nextActive ? 1 : -1),
        inactiveCount: prev.inactiveCount + (nextActive ? -1 : 1),
      }));
      toast.success(
        nextActive
          ? `"${service.itemName}" is now visible on Rate List`
          : `"${service.itemName}" hidden from Rate List`
      );
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update status'));
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteServiceApi(deleteTarget._id);
      toast.success(`"${deleteTarget.itemName}" deleted`);
      setDeleteTarget(null);
      if (services.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await fetchServices();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete service'));
    } finally {
      setDeleting(false);
    }
  }

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    serviceTypeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all';

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setServiceTypeFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setPage(1);
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Services &amp; Rate List</h1>
          <p className={styles.subtitle}>
            Add, edit, show/hide, or remove laundry items and PKR rates.
          </p>
        </div>

        <Button onClick={openAddModal} className={styles.addbtn}>
          <Plus className={styles.icon} />
          <span>Add Service</span>
        </Button>
      </div>

      <div className={styles.stats}>
        <StatCard
          label="Total"
          value={loading ? '—' : stats.totalServices}
          icon={Tag}
          accent="indigo"
        />
        <StatCard
          label="Active"
          value={loading ? '—' : stats.activeCount}
          icon={Sparkles}
          accent="emerald"
        />
        <StatCard
          label="Hidden"
          value={loading ? '—' : stats.inactiveCount}
          icon={EyeOff}
          accent="amber"
        />
      </div>

      <Card className={styles.filtercard}>
        <div className={styles.filters}>
          <div className={[styles.field, styles.searchfield].join(' ')}>
            <label htmlFor="service-search" className={styles.fieldlabel}>
              Search Item
            </label>
            <div className={styles.searchwrap}>
              <Search className={styles.searchicon} />
              <input
                id="service-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search item (e.g. Shirt, Bedsheet)..."
                className={styles.searchinput}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="service-type" className={styles.fieldlabel}>
              Service Type
            </label>
            <select
              id="service-type"
              value={serviceTypeFilter}
              onChange={(e) => {
                setServiceTypeFilter(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="all">All Service Types</option>
              {SERVICE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="service-category" className={styles.fieldlabel}>
              Category
            </label>
            <select
              id="service-category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="all">All Categories</option>
              {SERVICE_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="service-status" className={styles.fieldlabel}>
              Status
            </label>
            <select
              id="service-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className={styles.clearrow}>
            <button type="button" onClick={clearFilters} className={styles.clearbtn}>
              Clear all filters
            </button>
          </div>
        )}
      </Card>

      {loading ? (
        <AdminServicesSkeleton />
      ) : fetchError ? (
        <Card className={styles.statebox}>
          <div className={styles.errorbadge}>
            <AlertCircle className={styles.stateicon} />
          </div>
          <p className={styles.statetitle}>Unable to load services</p>
          <p className={styles.statesub}>{fetchError}</p>
          <div className={styles.stateactions}>
            <Button variant="outline" size="sm" onClick={fetchServices}>
              <RefreshCw className={styles.icon} />
              <span>Retry</span>
            </Button>
          </div>
        </Card>
      ) : services.length === 0 ? (
        <Card className={styles.statebox}>
          <div className={styles.emptybadge}>
            <Tag className={styles.stateicon} />
          </div>
          <p className={styles.statetitle}>No services found</p>
          <p className={styles.statesub}>
            {hasActiveFilters
              ? 'No items match your current search or filters.'
              : 'Get started by adding your first laundry item and PKR rate.'}
          </p>
          <div className={styles.stateactions}>
            {hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Reset Filters
              </Button>
            ) : (
              <Button size="sm" onClick={openAddModal}>
                <Plus className={styles.icon} />
                <span>Add First Service</span>
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className={styles.cards}>
            {services.map((service) => {
              const isToggling = togglingId === service._id;
              return (
                <Card key={service._id} className={styles.itemcard}>
                  <dl className={styles.datalist}>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Item</dt>
                      <dd className={styles.itemval}>
                        <img
                          src={getServiceImage(service)}
                          alt={service.itemName}
                          loading="lazy"
                          className={styles.thumb}
                        />
                        <span className={styles.dataval}>{service.itemName}</span>
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Category</dt>
                      <dd>
                        <Badge color={SERVICE_CATEGORY_BADGE_COLORS[service.category]}>
                          {SERVICE_CATEGORY_LABELS[service.category]}
                        </Badge>
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Service Type</dt>
                      <dd>
                        <Badge color={SERVICE_TYPE_BADGE_COLORS[service.serviceType]}>
                          {SERVICE_TYPE_LABELS[service.serviceType]}
                        </Badge>
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Price</dt>
                      <dd className={styles.priceval}>
                        {formatPkrPerPiece(service.pricePerPiece)}
                      </dd>
                    </div>
                    <div className={styles.datarow}>
                      <dt className={styles.datalabel}>Status</dt>
                      <dd>
                        <StatusBadge isActive={service.isActive} />
                      </dd>
                    </div>
                  </dl>

                  <div className={styles.cardactions}>
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      loading={isToggling}
                      onClick={() => handleToggleStatus(service)}
                    >
                      {service.isActive ? (
                        <>
                          <EyeOff className={styles.smallicon} />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className={styles.smallicon} />
                          <span>Show</span>
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      onClick={() => openEditModal(service)}
                    >
                      <Pencil className={styles.smallicon} />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="dangerOutline"
                      size="sm"
                      fullWidth
                      onClick={() => setDeleteTarget(service)}
                    >
                      <Trash2 className={styles.smallicon} />
                      <span>Delete</span>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className={styles.tablecard}>
            <div className={styles.tablewrap}>
              <table className={styles.table}>
                <thead className={styles.thead}>
                  <tr>
                    <th className={styles.th}>Item</th>
                    <th className={styles.th}>Category</th>
                    <th className={styles.th}>Service Type</th>
                    <th className={styles.thright}>Price</th>
                    <th className={styles.th}>Status</th>
                    <th className={styles.thright}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => {
                    const isToggling = togglingId === service._id;
                    return (
                      <tr key={service._id} className={styles.tr}>
                        <td className={styles.tdname}>
                          <div className={styles.itemcell}>
                            <img
                              src={getServiceImage(service)}
                              alt={service.itemName}
                              loading="lazy"
                              className={styles.thumb}
                            />
                            <span>{service.itemName}</span>
                          </div>
                        </td>
                        <td className={styles.td}>
                          <Badge color={SERVICE_CATEGORY_BADGE_COLORS[service.category]}>
                            {SERVICE_CATEGORY_LABELS[service.category]}
                          </Badge>
                        </td>
                        <td className={styles.td}>
                          <Badge color={SERVICE_TYPE_BADGE_COLORS[service.serviceType]}>
                            {SERVICE_TYPE_LABELS[service.serviceType]}
                          </Badge>
                        </td>
                        <td className={styles.tdprice}>
                          {formatPkrPerPiece(service.pricePerPiece)}
                        </td>
                        <td className={styles.td}>
                          <div className={styles.statuscell}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={service.isActive}
                              aria-label={`Toggle ${service.itemName} visibility`}
                              disabled={isToggling}
                              onClick={() => handleToggleStatus(service)}
                              className={styles.switchbtn}
                            >
                              <span
                                className={[
                                  styles.track,
                                  service.isActive ? styles.trackon : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                <span
                                  className={[
                                    styles.thumb,
                                    service.isActive ? styles.thumbon : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' ')}
                                />
                              </span>
                            </button>
                            <StatusBadge isActive={service.isActive} />
                          </div>
                        </td>
                        <td className={styles.td}>
                          <div className={styles.tableactions}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(service)}
                            >
                              <Pencil className={styles.smallicon} />
                              <span>Edit</span>
                            </Button>
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => setDeleteTarget(service)}
                            >
                              <Trash2 className={styles.smallicon} />
                              <span>Delete</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className={styles.pager}>
            <p className={styles.pageinfo}>
              Page <span className={styles.pagestrong}>{pagination.page}</span> of{' '}
              <span className={styles.pagestrong}>{pagination.totalPages}</span> ({pagination.total}{' '}
              services)
            </p>
            <div className={styles.pagerbtns}>
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className={styles.icon} />
                <span>Prev</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight className={styles.icon} />
              </Button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={formModalOpen}
        onClose={closeFormModal}
        title={editingService ? 'Edit Service' : 'Add New Service'}
        subtitle={
          editingService
            ? 'Update item details or PKR rate. Changes reflect immediately on /rates.'
            : 'Define a laundry item, category, service type, and whole PKR price.'
        }
      >
        <form onSubmit={handleSubmit(onSubmitServiceForm)} className={styles.modalform} noValidate>
          <FormInput
            label="Item Name"
            required
            placeholder="e.g. Shirt, Pant, Double Bedsheet"
            error={errors.itemName?.message}
            {...register('itemName')}
          />

          <div className={styles.formrow}>
            <FormSelect
              label="Category"
              required
              options={SERVICE_CATEGORY_OPTIONS}
              error={errors.category?.message}
              {...register('category')}
            />

            <FormSelect
              label="Service Type"
              required
              options={SERVICE_TYPE_OPTIONS}
              error={errors.serviceType?.message}
              {...register('serviceType')}
            />
          </div>

          <FormInput
            label="Price per Piece (PKR)"
            required
            type="text"
            inputMode="numeric"
            placeholder="e.g. 50"
            hint="Whole PKR only (minimum Rs. 1, no decimals)"
            error={errors.pricePerPiece?.message}
            {...register('pricePerPiece')}
          />

          <div className={styles.imageblock}>
            <div className={styles.imagehead}>
              <span className={styles.fieldlabel}>Product Image</span>
              <span className={styles.imagehint}>
                {String(watchedImageUrl || '').trim() ? 'Custom image' : 'Auto default'}
              </span>
            </div>

            <div className={styles.previewwrap}>
              <div className={styles.previewbox}>
                <img
                  src={previewImageUrl}
                  alt={watchedItemName || 'Product preview'}
                  className={styles.previewimg}
                />
              </div>

              <div className={styles.uploadcol}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageFileChange}
                  className={styles.fileinput}
                />
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  loading={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className={styles.smallicon} />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload from Device'}</span>
                </Button>

                {String(watchedImageUrl || '').trim() && (
                  <Button
                    variant="ghost"
                    size="sm"
                    fullWidth
                    disabled={uploadingImage}
                    onClick={() =>
                      setValue('imageUrl', '', { shouldValidate: true, shouldDirty: true })
                    }
                  >
                    <RotateCcw className={styles.smallicon} />
                    <span>Use Default Image</span>
                  </Button>
                )}

                <p className={styles.uploadnote}>JPG, PNG, or WebP (max 3 MB)</p>
              </div>
            </div>

            <FormInput
              label="Or Paste Image URL"
              type="text"
              placeholder="https://example.com/photo.jpg"
              error={errors.imageUrl?.message}
              {...register('imageUrl')}
            />

            <div className={styles.presetblock}>
              <span className={styles.presettitle}>
                <ImagePlus className={styles.smallicon} />
                <span>Or Choose from Studio Gallery</span>
              </span>
              <div className={styles.presetgrid}>
                {PRESET_SERVICE_IMAGES.map((preset) => {
                  const active = String(watchedImageUrl || '').trim() === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      title={preset.label}
                      aria-label={`Select ${preset.label} studio image`}
                      aria-pressed={active}
                      onClick={() =>
                        setValue('imageUrl', preset.url, { shouldValidate: true, shouldDirty: true })
                      }
                      className={[styles.presetbtn, active ? styles.presetactive : '']
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <img src={preset.url} alt={preset.label} className={styles.presetimg} />
                      <span className={styles.presetlabel}>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <label className={styles.checkboxrow}>
            <div>
              <span className={styles.checktitle}>Visible on Public Rate List</span>
              <span className={styles.checksub}>Uncheck to save as hidden/inactive</span>
            </div>
            <input type="checkbox" className={styles.checkbox} {...register('isActive')} />
          </label>

          <div className={styles.modalactions}>
            <Button
              variant="outline"
              disabled={isSubmitting || uploadingImage}
              onClick={closeFormModal}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting} disabled={uploadingImage}>
              {editingService ? 'Save Changes' : 'Add Service'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Service?"
        subtitle={
          deleteTarget
            ? `${deleteTarget.itemName} • ${SERVICE_CATEGORY_LABELS[deleteTarget.category]} • ${SERVICE_TYPE_LABELS[deleteTarget.serviceType]}`
            : ''
        }
      >
        <p className={styles.modaltext}>
          This service will be removed from the Rate List and admin catalog (soft-deleted). You can
          always add an item with the same name again later.
        </p>

        <div className={styles.modalactions}>
          <Button variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
            Yes, Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
