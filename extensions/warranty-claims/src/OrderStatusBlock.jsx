import {
  BlockStack,
  reactExtension,
  TextBlock,
  Button,
  Page,
  InlineStack,
  InlineLayout,
  View,
  Modal,
  ScrollView,
  TextField
} from "@shopify/ui-extensions-react/customer-account";
import { useEffect, useState } from "react";

// Constants
const API_ENDPOINTS = {
  GET_WARRANTY_CLAIMS: 'https://bestway-bc-app--development.gadget.app/getWarrantyClaims',
  GET_CLAIM_DETAILS: 'https://bestway-bc-app--development.gadget.app/getWarrantyClaimDetails',
  UPDATE_CLAIM_DETAILS: 'https://bestway-bc-app--development.gadget.app/updateWarrantyClaimDetails',
};

const ITEMS_PER_PAGE = 10;

// Utility Functions
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric'
    });
  } catch {
    return 'N/A';
  }
};

const transformApiData = (apiData) => {
  const data = apiData?.data?.value?.[0];
  if (!data) return null;

  const [firstName, lastName] = (data.name || '').split(' ');
  
  return {
    customer_id: data.customerNo,
    serialno: data.eShopCnctBWServiceOrderLineNew?.[0]?.batch,
    order_id: data.no,
    warranty_item_id: '',
    serviceordertype: data.serviceOrderType,
    purchase_date: data.eShopCnctBWServiceOrderLineNew?.[0]?.purchasedDate,
    description: data.description,
    store: data.eShopCnctBWServiceOrderLineNew?.[0]?.store,
    price: data.eShopCnctBWServiceOrderLineNew?.[0]?.price,
    first_name: firstName || '',
    last_name: lastName || '',
    phone_no: data.phoneNo,
    email: data.eMail,
    address: data.address,
    county: data.county,
    city: data.city,
    post_code: data.postCode,
    country_id: data.shiptoCountryRegionCode
  };
};

export default reactExtension(
  "customer-account.page.render",
  () => <WarrantyClaimsPage />
);

// Custom Hooks
function useWarrantyClaims() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchClaims = async (customerId) => {
    try {
      setLoading(true);
      const response = await fetch(API_ENDPOINTS.GET_WARRANTY_CLAIMS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ customerId })
      });

      const apiData = await response.json();
      const warrantyClaims = JSON.parse(apiData?.data?.value || '{}');
      setClaims(warrantyClaims.WarrantyClaims || []);
    } catch (err) {
      console.error('Error fetching warranty claims:', err);
      setError(err);
      setClaims([]);
    } finally {
      setLoading(false);
    }
  };

  return { claims, loading, error, fetchClaims };
}

function useClaimDetails() {
  const [modalData, setModalData] = useState(null);
  const [editedData, setEditedData] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchDetails = async (orderId) => {
    try {
      setModalLoading(true);
      setModalData(null);
      setIsEditMode(false);
      setEditedData(null);

      const response = await fetch(API_ENDPOINTS.GET_CLAIM_DETAILS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ orderId })
      });

      const apiData = await response.json();
      const transformedData = transformApiData(apiData);
      
      setModalData(transformedData);
      setEditedData(transformedData);
    } catch (err) {
      console.error('Error fetching modal data:', err);
      setModalData({ error: 'Failed to load details' });
    } finally {
      setModalLoading(false);
    }
  };

  const updateDetails = async () => {
    try {
      setIsUpdating(true);

      const response = await fetch(API_ENDPOINTS.UPDATE_CLAIM_DETAILS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ request: editedData })
      });

      const result = await response.json();
      console.log('Update result:', result);

      setModalData(editedData);
      setIsEditMode(false);
    } catch (err) {
      console.error('Error updating data:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setEditedData(prev => ({ ...prev, [field]: value }));
  };

  const resetModal = () => {
    setModalData(null);
    setEditedData(null);
    setIsEditMode(false);
  };

  return {
    modalData,
    editedData,
    modalLoading,
    isEditMode,
    isUpdating,
    fetchDetails,
    updateDetails,
    handleFieldChange,
    setIsEditMode,
    resetModal
  };
}

function WarrantyClaimsPage() {
  const [currentPage, setCurrentPage] = useState(1);
  
  const { claims, loading, fetchClaims } = useWarrantyClaims();
  const {
    modalData,
    editedData,
    modalLoading,
    isEditMode,
    isUpdating,
    fetchDetails,
    updateDetails,
    handleFieldChange,
    setIsEditMode
  } = useClaimDetails();

  // Fetch customer ID and warranty claims on mount
  useEffect(() => {
    const fetchCustomerAndClaims = async () => {
      try {
        const customerQuery = {
          query: `query {
            customer {
              id
            }
          }`
        };

        const result = await fetch(
          "shopify://customer-account/api/2024-10/graphql.json",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(customerQuery)
          }
        );

        const { data } = await result.json();
        if (data?.customer?.id) {
          // Extract numeric ID from GID format: gid://shopify/Customer/7569325293602
          const customerId = data.customer.id.split('/').pop();
          await fetchClaims(customerId);
        }
      } catch (err) {
        console.error('Error fetching customer data:', err);
      }
    };

    fetchCustomerAndClaims();
  }, []);

  // Pagination calculations
  const totalPages = Math.ceil(claims.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentClaims = claims.slice(startIndex, endIndex);

  // Handle pagination
  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToPreviousPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

  const handleViewDetails = (claim) => {
    fetchDetails(claim.order_id);
  };

  if (loading) {
    return (
      <Page title="Warranty Claims table">
        <BlockStack inlineAlignment="center" spacing="loose">
          <TextBlock>Loading warranty claims...</TextBlock>
        </BlockStack>
      </Page>
    );
  }

  if (claims.length === 0) {
    return (
      <Page title="Warranty Claims table">
        <BlockStack inlineAlignment="center" spacing="loose">
          <TextBlock>No warranty claims found.</TextBlock>
        </BlockStack>
      </Page>
    );
  }

  return (
    <Page title="Warranty Claims table">
      {/* Table Container with background */}
      <ScrollView background="subdued" maxInlineSize='100%' direction="inline">
        <View background="subdued" >
          <BlockStack spacing="base">
            <View minInlineSize={900}>
              <BlockStack spacing="none">
                {/* Table Header */}
                <View background="base" padding="base" border="base">
                  <InlineLayout spacing="loose" blockAlignment="center">
                    <TextBlock emphasis="bold">Order ID</TextBlock>
                    <TextBlock emphasis="bold">Customer Name</TextBlock>
                    <TextBlock emphasis="bold">Status</TextBlock>
                    <TextBlock emphasis="bold">Tracking</TextBlock>
                    <TextBlock emphasis="bold">Created Date</TextBlock>
                    <TextBlock emphasis="bold">Complete</TextBlock>
                    <TextBlock emphasis="bold">Action</TextBlock>
                  </InlineLayout>
                </View>

                {/* Table Rows */}
                <BlockStack spacing="none">
                  {currentClaims.map((claim, index) => (
                    <View 
                      key={index} 
                      background="base" 
                      padding="base" 
                      border="base"
                    >
                      <InlineLayout spacing="loose" blockAlignment="center">
                        <TextBlock>{claim.order_id || 'N/A'}</TextBlock>
                        <TextBlock>{claim.web_name || 'N/A'}</TextBlock>
                        <TextBlock>{claim.status || 'N/A'}</TextBlock>
                        <TextBlock>{claim.tracking || 'N/A'}</TextBlock>
                        <TextBlock>{formatDate(claim.created)}</TextBlock>
                        <TextBlock>{claim.is_complete ? 'Yes' : 'No'}</TextBlock>
                        <TextBlock>
                          <Button 
                            kind="secondary" 
                            onPress={() => handleViewDetails(claim)}
                            overlay={
                              <Modal
                                id={`detail-modal-${index}`}
                                padding
                                title={`Warranty Claim Details - ${claim.order_id || 'N/A'}`}
                              >
                                <BlockStack spacing="loose">
                                  {modalLoading ? (
                                    <BlockStack inlineAlignment="center" spacing="loose">
                                      <TextBlock>Loading details...</TextBlock>
                                    </BlockStack>
                                  ) : modalData && modalData.error ? (
                                    <BlockStack spacing="loose">
                                      <TextBlock tone="critical">{modalData.error}</TextBlock>
                                    </BlockStack>
                                  ) : modalData && editedData ? (
                                    <>
                                      <BlockStack spacing="loose">
                                        {/* Order Information */}
                                        <TextBlock emphasis="bold">Order Information</TextBlock>
                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Customer ID</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.customer_id || ''} onChange={(value) => handleFieldChange('customer_id', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.customer_id || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Order ID</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.order_id || ''} onChange={(value) => handleFieldChange('order_id', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.order_id || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>

                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Serial Number</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.serialno || ''} onChange={(value) => handleFieldChange('serialno', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.serialno || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Warranty Item ID</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.warranty_item_id || ''} onChange={(value) => handleFieldChange('warranty_item_id', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.warranty_item_id || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>

                                        {/* Product Information */}
                                        <TextBlock emphasis="bold">Product Information</TextBlock>
                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Service Order Type</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.serviceordertype || ''} onChange={(value) => handleFieldChange('serviceordertype', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.serviceordertype || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Purchase Date</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.purchase_date || ''} onChange={(value) => handleFieldChange('purchase_date', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{formatDate(modalData.purchase_date)}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>

                                        <BlockStack spacing="tight">
                                          <TextBlock tone="subdued">Description</TextBlock>
                                          {isEditMode ? (
                                            <TextField value={editedData.description || ''} onChange={(value) => handleFieldChange('description', value)} multiline={3} />
                                          ) : (
                                            <View background="subdued" padding="base">
                                              <TextBlock>{modalData.description || 'N/A'}</TextBlock>
                                            </View>
                                          )}
                                        </BlockStack>

                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Store</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.store || ''} onChange={(value) => handleFieldChange('store', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.store || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Price</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.price || ''} onChange={(value) => handleFieldChange('price', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.price ? `$${modalData.price}` : 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>

                                        {/* Customer Information */}
                                        <TextBlock emphasis="bold">Customer Information</TextBlock>
                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">First Name</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.first_name || ''} onChange={(value) => handleFieldChange('first_name', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.first_name || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Last Name</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.last_name || ''} onChange={(value) => handleFieldChange('last_name', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.last_name || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>

                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Phone Number</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.phone_no || ''} onChange={(value) => handleFieldChange('Phone_No', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.phone_no || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Email</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.email || ''} onChange={(value) => handleFieldChange('email', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.email || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>

                                        {/* Address Information */}
                                        <TextBlock emphasis="bold">Address Information</TextBlock>
                                        <BlockStack spacing="tight">
                                          <TextBlock tone="subdued">Address</TextBlock>
                                          {isEditMode ? (
                                            <TextField value={editedData.address || ''} onChange={(value) => handleFieldChange('Address', value)} multiline={2} />
                                          ) : (
                                            <View background="subdued" padding="base">
                                              <TextBlock>{modalData.address || 'N/A'}</TextBlock>
                                            </View>
                                          )}
                                        </BlockStack>

                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">County</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.county || ''} onChange={(value) => handleFieldChange('County', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.county || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">City</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.city || ''} onChange={(value) => handleFieldChange('City', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.city || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>

                                        <InlineLayout columns={['fill', 'fill']} spacing="loose">
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Post Code</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.post_code || ''} onChange={(value) => handleFieldChange('Post_Code', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.post_code || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                          <BlockStack spacing="tight">
                                            <TextBlock tone="subdued">Country ID</TextBlock>
                                            {isEditMode ? (
                                              <TextField value={editedData.country_id || ''} onChange={(value) => handleFieldChange('country_id', value)} />
                                            ) : (
                                              <View background="subdued" padding="base">
                                                <TextBlock>{modalData.country_id || 'N/A'}</TextBlock>
                                              </View>
                                            )}
                                          </BlockStack>
                                        </InlineLayout>
                                      </BlockStack>

                                      {/* Action Buttons */}
                                      <InlineStack spacing="base" inlineAlignment="end">
                                        {isEditMode ? (
                                          <>
                                            <Button kind="secondary" onPress={() => setIsEditMode(false)}>
                                              Cancel
                                            </Button>
                                            <Button 
                                              kind="primary" 
                                              onPress={updateDetails}
                                              loading={isUpdating}
                                            >
                                              Update
                                            </Button>
                                          </>
                                        ) : (
                                          <Button kind="primary" onPress={() => setIsEditMode(true)}>
                                            Edit
                                          </Button>
                                        )}
                                      </InlineStack>
                                    </>
                                  ) : (
                                    <TextBlock>Click to load details</TextBlock>
                                  )}
                                </BlockStack>
                              </Modal>
                            }
                          >View</Button>
                        </TextBlock>
                      </InlineLayout>
                    </View>
                  ))}
                </BlockStack>
              </BlockStack>
            </View>
            {/* Pagination Controls */}
            {/* <View background="base" padding="base" cornerRadius="small" border="base">
              <InlineStack inlineAlignment="center" blockAlignment="center" spacing="loose">
                <Button
                  kind="secondary"
                  onPress={goToPreviousPage}
                  disabled={currentPage === 1}
                >
                  Previous Page
                </Button>
                
                <TextBlock>
                  Showing {startIndex + 1}-{Math.min(endIndex, claims.length)} of {claims.length} entries
                </TextBlock>
                
                <Button
                  kind="secondary"
                  onPress={goToNextPage}
                  disabled={currentPage === totalPages}
                >
                  Next Page
                </Button>
              </InlineStack>
            </View> */}
          </BlockStack>
        </View>
      </ScrollView>
    </Page>
  );
}