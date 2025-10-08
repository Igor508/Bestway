import {
  BlockStack,
  reactExtension,
  TextBlock,
  Button,
  useApi,
  Page,
  InlineStack,
  InlineLayout,
  View,
  Modal,  
  useAuthenticatedAccountCustomer,
} from "@shopify/ui-extensions-react/customer-account";
import { useEffect, useState } from "react";

export default reactExtension(
  "customer-account.page.render",
  () => <RegisteredProductsPage />
);

function RegisteredProductsPage() {
  const { i18n } = useApi();
  const [products, setProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [product, setproduct] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const customer = useAuthenticatedAccountCustomer()
  const itemsPerPage = 10;

  

  useEffect(() => {
    const fetchProducts = async () => {
      const customerQuery = {
        query: `query {
          customer {
            id
            metafield(key: "magento_customer_id", namespace: "custom") {
              value
            }
          }
        }`,
      };

      const result = await fetch(
        "shopify://customer-account/api/2024-10/graphql.json",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(customerQuery),
        }
      );
      const { data } = await result.json();
      console.log('data', data);
      try {
        setLoading(true);
        const response = await fetch('https://bestway-bc-app.gadget.app/getRegisteredProducts', {
          method: 'POST',
          headers: {            
              'Content-Type': 'application/json',
              'Accept': 'application/json'
          },
          body: JSON.stringify({
              customerId: data.customer.metafield.value
          })
        });

        const apiData = await response.json();
        const values = JSON.parse(apiData?.data?.value);
        console.log('values', values);
        setProducts(values.serviceitemlist);
      } catch (error) {
        console.error('Error fetching products:', error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    } 
    console.log("customer", customer);
    fetchProducts();
  }, []);

  // Calculate pagination
  const totalPages = Math.ceil(products.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentProducts = products.slice(startIndex, endIndex);

  // Format date for display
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

  // Handle pagination
  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToPreviousPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

  const openProductModal = (product) => {
    setproduct(product);
    setIsModalOpen(true);
  };

  const closeProductModal = () => {
    setIsModalOpen(false);
    setproduct(null);
  };

  if (loading) {
    return (
      <Page title="Registration Table">
        <BlockStack inlineAlignment="center" spacing="loose">
          <TextBlock>Loading registered products...</TextBlock>
        </BlockStack>
      </Page>
    );
  }

  if (products.length === 0) {
    return (
      <Page title="Registration Table">
        <BlockStack inlineAlignment="center" spacing="loose">
          <TextBlock>No registered products found.</TextBlock>
        </BlockStack>
      </Page>
    );
  }

  return (
    <Page title="Registration Table">
      {/* Summary Section */}
      <View background="base">
        <BlockStack spacing="loose">
          {/* Table Header */}
          <BlockStack spacing="tight">
            
            <InlineLayout spacing="loose" blockAlignment="center" columns={['20%', '35%', '20%', '15%', '10%']}>
              <TextBlock tone="subdued" appearance="heading">Registration Number</TextBlock>
              <TextBlock tone="subdued" appearance="heading">Product Description</TextBlock>
              <TextBlock tone="subdued" appearance="heading">Serial Number</TextBlock>
              <TextBlock tone="subdued" appearance="heading">Date of Purchase</TextBlock>
              <TextBlock tone="subdued" appearance="heading">Action</TextBlock>
            </InlineLayout>
            
          </BlockStack>

          {/* Table Rows */}
          <BlockStack spacing="tight">
            {currentProducts.map((product, index) => (
              <BlockStack key={index} spacing="tight">
                
                  <InlineLayout spacing="loose" blockAlignment="center" columns={['20%', '35%', '20%', '15%', '10%']}>
                    <TextBlock>{product.no || 'N/A'}</TextBlock>
                    <TextBlock>{product.description || 'N/A'}</TextBlock>
                    <TextBlock>{product.serialNo || 'N/A'}</TextBlock>
                    <TextBlock>{formatDate(product.warrantyEndingDateLabor)}</TextBlock>
                    <Button kind="secondary" overlay={
                      <Modal
                        id="detail-modal"
                        padding
                        title={`Product Registration - ${product.no || 'N/A'}`}
                      >
                        
                        <BlockStack spacing="loose">
                          {/* Product Description and Category Row */}
                          <InlineLayout columns={['50%', '50%']} spacing="loose">
                            <BlockStack spacing="tight">
                              <TextBlock tone="subdued" appearance="heading">Product Description</TextBlock>
                              <View background="subdued" padding="base" cornerRadius="base">
                                <TextBlock>{product.description || 'N/A'}</TextBlock>
                              </View>
                            </BlockStack>
                            <BlockStack spacing="tight">
                              <TextBlock tone="subdued" appearance="heading">Product Category</TextBlock>
                              <View background="subdued" padding="base" cornerRadius="base">
                                <TextBlock>{product.category || 'N/A'}</TextBlock>
                              </View>
                            </BlockStack>
                          </InlineLayout>

                          {/* Price and Serial Number Row */}
                          <InlineLayout columns={['50%', '50%']} spacing="loose">
                            <BlockStack spacing="tight">
                              <TextBlock tone="subdued" appearance="heading">Price of Product</TextBlock>
                              <View background="subdued" padding="base" cornerRadius="base">
                                <TextBlock>{product.price ? `$${product.price}` : 'N/A'}</TextBlock>
                              </View>
                            </BlockStack>
                            <BlockStack spacing="tight">
                              <TextBlock tone="subdued" appearance="heading">Product Serial Number</TextBlock>
                              <View background="subdued" padding="base" cornerRadius="base">
                                <TextBlock>{product.serialNo || 'N/A'}</TextBlock>
                              </View>
                            </BlockStack>
                          </InlineLayout>

                          {/* Store and Date of Purchase Row */}
                          <InlineLayout columns={['50%', '50%']} spacing="loose">
                            <BlockStack spacing="tight">
                              <TextBlock tone="subdued" appearance="heading">Store of Purchase</TextBlock>
                              <View background="subdued" padding="base" cornerRadius="base">
                                <TextBlock>{product.store || 'N/A'}</TextBlock>
                              </View>
                            </BlockStack>
                            <BlockStack spacing="tight">
                              <TextBlock tone="subdued" appearance="heading">Date of Purchase</TextBlock>
                              <View background="subdued" padding="base" cornerRadius="base">
                                <TextBlock>{formatDate(product.warrantyEndingDateLabor)}</TextBlock>
                              </View>
                            </BlockStack>
                          </InlineLayout>

                          {/* Proof of Purchase Section */}
                          <BlockStack spacing="tight">
                            <TextBlock tone="subdued" appearance="heading">Uploaded Proof of Purchase</TextBlock>
                            <InlineLayout columns={['50%', '50%']} spacing="loose">
                              {product.proofOfPurchase ? (
                                <>
                                  <View background="subdued" padding="base" cornerRadius="base">
                                    <TextBlock>{product.proofOfPurchase}</TextBlock>
                                  </View>
                                  {product.proofOfPurchase2 && (
                                    <View background="subdued" padding="base" cornerRadius="base">
                                      <TextBlock>{product.proofOfPurchase2}</TextBlock>
                                    </View>
                                  )}
                                </>
                              ) : (
                                <TextBlock tone="subdued">No proof of purchase uploaded</TextBlock>
                              )}
                            </InlineLayout>
                          </BlockStack>
                        </BlockStack>
                      </Modal>
                    }>View</Button>
                  </InlineLayout>
                
                {index < currentProducts.length - 1 && (
                  <BlockStack spacing="tight">
                  </BlockStack>
                )}
              </BlockStack>
            ))}
          </BlockStack>

          {/* Pagination Controls */}
          <BlockStack spacing="tight">
            
            <InlineStack inlineAlignment="center" blockAlignment="center" spacing="loose">
              <Button
                kind="secondary"
                onPress={goToPreviousPage}
                disabled={currentPage === 1}
              >
                Previous Page
              </Button>
              
              <TextBlock>
                Showing {startIndex + 1}-{Math.min(endIndex, products.length)} of {products.length} entries
              </TextBlock>
              
              <Button
                kind="secondary"
                onPress={goToNextPage}
                disabled={currentPage === totalPages}
              >
                Next Page
              </Button>
            </InlineStack>
          </BlockStack>
                 </BlockStack>
       </View>
     </Page>
   );
 }