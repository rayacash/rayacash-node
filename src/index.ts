// El SDK oficial de Node.js para la API de Raya Cash.
//
// Estilo cliente (el recomendado):
//
//   import { RayaClient } from "rayacash";
//
//   const client = new RayaClient(); // lee la clave secreta de RAYA_SECRET_KEY
//   const payment = await client.payments.create({ amount: 15000, description: "Pedido #1042" });
//
// Estilo global, con la configuración del módulo:
//
//   import { config, Payment } from "rayacash";
//
//   config.apiKey = process.env.RAYA_SECRET_KEY;
//   const payment = await Payment.create({ amount: 15000 });
//
// Merchants (cobrar en nombre de las empresas que son tus clientes): el CVU de cada pago sale a
// nombre del descriptor del merchant y la plata se acredita en tu cuenta:
//
//   const merchant = await client.payments.merchants.create({
//     name: "Panadería Ejemplo",
//     descriptor: "PANADERIA EJEMPLO",
//     tax_id: "30715986423",
//   });
//   const payment = await client.payments.create({ amount: 15000, merchant: merchant.id });
//
// Links de pago (una página nuestra que compartís y donde tus clientes eligen y pagan): te avisamos
// con payment.succeeded, y metadata.payment_link trae el id del link:
//
//   const product = await client.products.create({ name: "Remera negra", unit_price: 15000 });
//   const link = await client.paymentLinks.create({ items: [{ product: product.id }] });
//   console.log(link.checkout_url);
//
// Cuentas dedicadas (un CVU fijo para cada cliente que te paga): lo que llega a su CVU se suma a
// tu saldo como un cobro y te lo avisamos con el webhook dedicated_account.transfer_received:
//
//   const account = await client.dedicatedAccounts.create({ amount: 45000 }, { idempotencyKey });
//   console.log(account.cvu, account.alias);
//
// Conciliación (consultar por su COELSA ID una transferencia que te hicieron; es solo una
// consulta, sin Idempotency-Key): listed si ya la registramos, con el objeto en listed (antes de
// entregar, mirá su status):
//
//   const reconciliation = await client.reconciliations.create({ coelsa_id });
//   console.log(reconciliation.status, reconciliation.listed?.id);
//
// Raya Connect, apps y cuentas conectadas (cobrar a nombre de otra cuenta, con tu comisión):
//
//   const token = await client.oauth.token({ client_id, client_secret, code, redirect_uri });
//   const connected = new RayaClient(token.access_token);
//   const order = await connected.connect.orders.create({ items, fee: 500 });
//
// Identidad (verificar la identidad de tus clientes con su DNI y una prueba de vida):
//
//   const verification = await client.identity.verifications.create({ type: "document" });
//
// Raya PSP (solo cuentas de empresa con Raya PSP activado): un CVU a nombre de cada
// cliente (con Identidad alcanza con su verificación: su CUIL y su nombre salen de ahí), y
// transferencias en su nombre con la idempotencyKey obligatoria:
//
//   const customer = await client.psp.customers.create({ identity_verification: verification.id });
//   await client.psp.transfers.create(
//     { customer: customer.id, amount: 18350.5, destination },
//     { idempotencyKey },
//   );
//
// Facturador (facturas electrónicas de ARCA con tu punto de venta y tu certificado): crear una
// factura con el DNI de tu cliente y el total, con la idempotencyKey obligatoria. Vuelve pending y
// el resultado llega por webhook (invoice.issued, invoice.rejected o invoice.failed):
//
//   const invoice = await client.invoices.create(
//     { dni: "12345678", amount: 15000 },
//     { idempotencyKey },
//   );
//
// En un sandbox, con su clave secreta de prueba (raya_sk_test_…), simular la transferencia:
//
//   const paid = await client.testHelpers.payments.simulateTransfer(payment.id);
//
// Referencia de la API: https://raya.cash/api

export { Balance } from "./balance.ts";
export type { BalanceService } from "./balanceService.ts";
export type { RawRequestParams, RayaClientOptions } from "./client.ts";
export { RayaClient } from "./client.ts";
export type { GlobalConfig } from "./config.ts";
export { config, DEFAULT_API_BASE } from "./config.ts";
export type { ConnectOrderStatus } from "./connectOrder.ts";
export { ConnectOrder } from "./connectOrder.ts";
export type { ConnectPayoutStatus } from "./connectPayout.ts";
export { ConnectPayout } from "./connectPayout.ts";
export type {
  ConnectOrderBackUrlsParams,
  ConnectOrderCreateParams,
  ConnectOrderItemParams,
  ConnectOrderService,
  ConnectPayoutCreateParams,
  ConnectPayoutListParams,
  ConnectPayoutService,
  ConnectService,
} from "./connectService.ts";
export type { DedicatedAccountClosedBy, DedicatedAccountStatus } from "./dedicatedAccount.ts";
export { DedicatedAccount } from "./dedicatedAccount.ts";
export type {
  DedicatedAccountCreateParams,
  DedicatedAccountService,
} from "./dedicatedAccountService.ts";
export type {
  DedicatedAccountTransferReturnReason,
  DedicatedAccountTransferStatus,
} from "./dedicatedAccountTransfer.ts";
export { DedicatedAccountTransfer } from "./dedicatedAccountTransfer.ts";
// Los nombres de la 1.1.0, deprecados hasta la 2.0.0: ver deprecated.ts.
export type {
  CheckoutBackUrlsParams,
  CheckoutCreateParams,
  CheckoutItemParams,
  CheckoutOrdersService,
  CheckoutService,
  CheckoutStatus,
} from "./deprecated.ts";
export { Checkout } from "./deprecated.ts";
export type { Amount, DecimalLike } from "./encoding.ts";
export type { RayaErrorOptions } from "./errors.ts";
export {
  APIConnectionError,
  APIError,
  AuthenticationError,
  ConflictError,
  IdempotencyError,
  InvalidRequestError,
  NotFoundError,
  PermissionDeniedError,
  RateLimitError,
  RayaError,
  SignatureVerificationError,
  UnprocessableEntityError,
} from "./errors.ts";
export type { EventType } from "./event.ts";
export { Event } from "./event.ts";
export { setAppInfo } from "./global.ts";
export type {
  IdentityService,
  IdentityVerificationCreateParams,
  IdentityVerificationListParams,
  IdentityVerificationService,
} from "./identityService.ts";
export type {
  IdentityVerificationCheckStatus,
  IdentityVerificationDeclineCode,
  IdentityVerificationStatus,
  IdentityVerificationType,
} from "./identityVerification.ts";
export { IdentityVerification } from "./identityVerification.ts";
export { IdentityVerificationFiles } from "./identityVerificationFiles.ts";
export type {
  InvoiceConcept,
  InvoiceFailureCode,
  InvoiceStatus,
  InvoiceType,
} from "./invoice.ts";
export { Invoice } from "./invoice.ts";
export type { InvoiceCreateParams, InvoiceListParams, InvoiceService } from "./invoiceService.ts";
export { ListObject } from "./listObject.ts";
export type { MerchantDeactivatedBy, MerchantStatus } from "./merchant.ts";
export { Merchant } from "./merchant.ts";
export type {
  MerchantCreateParams,
  MerchantListParams,
  MerchantService,
  MerchantUpdateParams,
} from "./merchantService.ts";
export type { OAuthService, OAuthTokenOptions, OAuthTokenParams } from "./oauthService.ts";
export { OAuth, OAuthToken } from "./oauthToken.ts";
export type { PaymentStatus } from "./payment.ts";
export { Payment } from "./payment.ts";
export type { PaymentLinkStatus } from "./paymentLink.ts";
export { PaymentLink } from "./paymentLink.ts";
export type {
  PaymentLinkAfterPaymentMessageParams,
  PaymentLinkAfterPaymentParams,
  PaymentLinkAfterPaymentRedirectParams,
  PaymentLinkCollectParams,
  PaymentLinkCreateParams,
  PaymentLinkCustomItemParams,
  PaymentLinkItemParams,
  PaymentLinkListParams,
  PaymentLinkListPaymentsParams,
  PaymentLinkProductItemParams,
  PaymentLinkPromotionParams,
  PaymentLinkService,
  PaymentLinkUpdateParams,
} from "./paymentLinkService.ts";
export type { PaymentCreateParams, PaymentService } from "./paymentService.ts";
export type { ProductStatus } from "./product.ts";
export { Product } from "./product.ts";
export type {
  ProductCreateParams,
  ProductListParams,
  ProductService,
  ProductUpdateParams,
} from "./productService.ts";
export { PspBalance } from "./pspBalance.ts";
export type {
  PspCustomerBlockedBy,
  PspCustomerDeclineCode,
  PspCustomerPersonType,
  PspCustomerStatus,
  PspCvuStatus,
} from "./pspCustomer.ts";
export { PspCustomer } from "./pspCustomer.ts";
export { PspCustomerBalance } from "./pspCustomerBalance.ts";
export type { PspDocumentRequestStatus } from "./pspDocumentRequest.ts";
export { PspDocumentRequest } from "./pspDocumentRequest.ts";
export type {
  PspBalanceService,
  PspCustomerCreateCompanyParams,
  PspCustomerCreateParams,
  PspCustomerCreateWithPhotosParams,
  PspCustomerCreateWithVerificationParams,
  PspCustomerListParams,
  PspCustomerService,
  PspService,
  PspTransferCreateParams,
  PspTransferListParams,
  PspTransferService,
} from "./pspService.ts";
export type { PspTransferDirection, PspTransferStatus } from "./pspTransfer.ts";
export { PspTransfer } from "./pspTransfer.ts";
export { RayaObject } from "./rayaObject.ts";
export type {
  ReconciliationDestination,
  ReconciliationReturnReason,
  ReconciliationReturnStatus,
  ReconciliationStatus,
} from "./reconciliation.ts";
export { Reconciliation } from "./reconciliation.ts";
export type {
  ReconciliationCreateParams,
  ReconciliationService,
} from "./reconciliationService.ts";
export type {
  ConnectPayoutCreateOptions,
  InvoiceCreateOptions,
  PostRequestOptions,
  PspTransferCreateOptions,
  RequestOptions,
  TransferCreateOptions,
} from "./requestOptions.ts";
export type { Fetch } from "./requestor.ts";
export { RayaResponse } from "./response.ts";
// Solo como tipos, como los demás servicios: los exports de runtime no cambian.
export type {
  PaymentSimulateTransferParams,
  SandboxHelpersService,
  SandboxPaymentHelpersService,
} from "./sandboxHelpersService.ts";
export type { TransferDirection, TransferStatus } from "./transfer.ts";
export { Transfer } from "./transfer.ts";
export type {
  TransferCreateParams,
  TransferListParams,
  TransferService,
} from "./transferService.ts";
export type { UserIdentificationType, UserSex, UserType } from "./user.ts";
export { User } from "./user.ts";
export type { UserService } from "./userService.ts";
export type { AppInfo } from "./util.ts";
export { VERSION } from "./version.ts";
export type { Payload } from "./webhook.ts";
export { Webhook, WebhookSignature } from "./webhook.ts";
