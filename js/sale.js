
const USE_PROXY = true;
const API_DIRECT = 'https://fielddesk.in/app/api/';
const PROXY_URL = 'proxy.php';

function apiUrl(endpoint, params = {}) {
    if (USE_PROXY) {
        const qs = new URLSearchParams({ endpoint, ...params }).toString();
        return PROXY_URL + '?' + qs;
    } else {
        const qs = new URLSearchParams(params).toString();
        return API_DIRECT + endpoint + (qs ? '?' + qs : '');
    }
}
let rowCount = 0;
let companyState = '';
let customerState = '';

async function loadInvoiceNumber() {
    $('#invnoLoader').show();
    try {
        const res = await fetch(apiUrl('getsalesinvno.php'));
        const data = await res.json();

        const prefix = (data.invoice_prefix || 'FD-').replace(/-$/, '');
        const invno = data.invno || '';
        const state = data.company_state || '';

        $('#invoiceNumber')
            .val(prefix + '-' + invno)
            .attr('data-state', state);
        $('#transactionId').val(invno);
        companyState = state;

    } catch (err) {
        $('#invoiceNumber').val('FD-??').css('color', '#e53935');
    } finally {
        $('#invnoLoader').hide();
    }
}

function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    $('#invoiceDate').val(today);
}

function initCustomerDropdown() {
    $('#companyNameSelectDD').select2({
        placeholder: 'Select Options',
        allowClear: true,
        ajax: {
            url: PROXY_URL + '?endpoint=fetch_customers.php',
            dataType: 'json',
            delay: 300,
            data: params => ({ searchTerm: params.term || '' }),
            processResults: data => {
                const list = Array.isArray(data) ? data : (data.data || []);
                return {
                    results: list.map(c => ({
                        id: c.id || c.customer_id || c.enc_id,
                        text: c.text || c.name || c.company_name
                    }))
                };
            },
            cache: true
        },
        minimumInputLength: 0
    });

    $('#companyNameSelectDD').on('select2:select', function (e) {
        loadCustomerDetails(e.params.data.id);
    });
    $('#companyNameSelectDD').on('select2:clear', clearCustomerDetails);
}


async function loadCustomerDetails(customerId) {
    try {
        const res = await fetch(apiUrl('customer.php', { getcustomerid: customerId }));
        const data = await res.json();
        const c = (data.data && data.data[0]) ? data.data[0] : (data[0] || data);

        console.log('Customer API response:', c);

        $('#billingAddress').val(c.address || '');
        $('#billingContact').val(c.contact || c.mobile || '');
        $('#billingGstNumber').val(c.gst_no || c.gst || '');
        $('#billingArea').val(c.area || '');
        $('#billingState').val(c.state || '');
        $('#shippingAddress').val(c.shipping_address || c.address || '');
        $('#shippingArea').val(c.shipping_area || c.area || '');
        $('#shippingContact').val(c.shipping_contact || c.contact || c.mobile || '');

        $('#dispBillingAddress').text(c.address || '-');
        $('#dispBillingContact').text(c.contact || c.mobile || '-');
        $('#dispBillingGst').text(c.gst_no || c.gst || '-');
        $('#dispShippingAddress').text(c.shipping_address || c.address || '-');
        $('#dispShippingArea').text(c.shipping_area || c.area || '-');
        $('#dispShippingContact').text(c.shipping_contact || c.contact || c.mobile || '-');

        customerState = c.state || '';
        console.log('Customer loaded | State:', customerState, '| Company State:', companyState);
        recalculateAll();
    } catch (err) {
        console.error('customer.php error:', err);
    }
}

function clearCustomerDetails() {
    ['billingAddress', 'billingContact', 'billingGstNumber', 'billingArea', 'billingState',
        'shippingAddress', 'shippingArea', 'shippingContact'].forEach(id => $('#' + id).val(''));
    ['dispBillingAddress', 'dispBillingContact', 'dispBillingGst',
        'dispShippingAddress', 'dispShippingArea', 'dispShippingContact']
        .forEach(id => $('#' + id).text('-'));
    customerState = '';
}

function addItemRow() {
    rowCount++;
    const n = rowCount;
    const row = `
    <tr id="row_${n}">
        <td style="text-align:center;vertical-align:middle;">${n}</td>
        <td style="min-width:160px;">
            <input type="hidden" id="itemserialNumber_${n}" name="serialno[]" value="">
            <select id="itemName_${n}" name="itemname[]" style="width:100%;" class="item-dd"></select>
        </td>
        <td><input type="number" id="itemQuantity_${n}" name="qty[]"
                class="form-control row-input" value="1" min="1"
                data-row="${n}" style="height:30px;font-size:12px;"></td>
        <td>
            <select id="itemRateTypeCheckbox_${n}" name="ratetype[]"
                    class="form-select row-input" data-row="${n}"
                    style="height:30px;font-size:12px;">
                <option value="W.O. TAX">W.O. TAX</option>
                <option value="W. TAX">W. TAX</option>
            </select>
        </td>
        <td><input type="number" id="itemGstPer_${n}" name="gst_per[]"
                class="form-control row-input" value="0" min="0" max="100"
                data-row="${n}" style="height:30px;font-size:12px;"></td>
        <td><input type="number" id="itemRate_${n}" name="rate[]"
                class="form-control row-input" value="0" min="0"
                data-row="${n}" style="height:30px;font-size:12px;"></td>
        <td>
            <select id="itemDiscTypeDD_${n}" name="disc_type[]"
                    class="form-select row-input" data-row="${n}"
                    style="height:30px;font-size:12px;">
                <option value="FIXED">FIXED(₹)</option>
                <option value="PERCENTAGE">PERCENT(%)</option>
            </select>
        </td>
        <td>
            <input type="hidden" id="itemDiscValue_${n}" name="disc_value[]" value="0">
            <input type="number" id="itemDiscAmount_${n}" name="disc_amt[]"
                class="form-control row-input" value="0" min="0"
                data-row="${n}" style="height:30px;font-size:12px;">
        </td>
        <td>
            <span id="itemTotalDisp_${n}" style="color:#1b6fc8;font-weight:600;font-size:13px;white-space:nowrap;">0.00</span>
            <input type="hidden" id="itemTotalInput_${n}" name="amount[]" value="0">
        </td>
        <td><input type="number" id="itemWarranty_${n}" name="wr[]"
                class="form-control" value="0" min="0"
                style="height:30px;font-size:12px;"></td>
        <td><button type="button" class="btn-sr-no" onclick="openSrNoModal(${n})">SR. NO.</button></td>
        <td><button type="button" class="btn-delete" onclick="deleteRow(${n})">🗑</button></td>
    </tr>`;

    $('#itemsBody').append(row);
    initItemDropdown(n);
    bindRowEvents(n);
}

function initItemDropdown(n) {
    $('#itemName_' + n).select2({
        placeholder: 'Select Item/Service',
        allowClear: true,
        ajax: {
            url: PROXY_URL + '?endpoint=fetch_allitem.php',
            dataType: 'json',
            delay: 300,
            data: params => ({ searchTerm: params.term || '' }),
            processResults: data => {
                const list = Array.isArray(data) ? data : (data.data || []);
                return {
                    results: list.map(i => ({
                        id: i.id,
                        text: i.itemname || i.item_name || i.name || i.text
                    }))
                };

            },
            cache: true
        },
        minimumInputLength: 0,
        width: '100%'
    });

    $('#itemName_' + n).on('select2:select', function (e) {
        loadItemDetails(e.params.data.id, n);
    });
}

async function loadItemDetails(itemId, n) {
    try {
        const res = await fetch(apiUrl('itemmaster.php', { getitemid: itemId }));
        const data = await res.json();
        const item = data.item || data[0] || data;
        const d = (data.data && data.data[0]) ? data.data[0] : (data[0] || data);
        $('#itemGstPer_' + n).val(d.gst || 0);
        $('#itemRate_' + n).val(d.sal_rate || 0);
        $('#itemWarranty_' + n).val(d.warranty || 0);
        if (d.gst && parseInt(d.gst) > 0) {
            $('#itemRateTypeCheckbox_' + n).val('W. TAX');
        }
        calculateRow(n);

        console.log('item loaded for row', n, item);
    } catch (err) {
        console.error('itemmaster.php error:', err);
    }
}

function bindRowEvents(n) {
    $(document).on('change input', '#itemQuantity_' + n + ', #itemRate_' + n +
        ', #itemGstPer_' + n + ', #itemDiscAmount_' + n +
        ', #itemDiscTypeDD_' + n + ', #itemRateTypeCheckbox_' + n, function () {
            calculateRow(n);
        });
}

function deleteRow(n) {
    $('#row_' + n).remove();
    renumberRows();
    recalculateAll();
}

function renumberRows() {
    $('#itemsBody tr').each(function (i) {
        $(this).find('td:first').text(i + 1);
    });
}

function calculateRow(n) {
    const qty = parseFloat($('#itemQuantity_' + n).val()) || 0;
    const rate = parseFloat($('#itemRate_' + n).val()) || 0;
    const gstPer = parseFloat($('#itemGstPer_' + n).val()) || 0;
    const discAmt = parseFloat($('#itemDiscAmount_' + n).val()) || 0;
    const discType = $('#itemDiscTypeDD_' + n).val();
    const rateType = $('#itemRateTypeCheckbox_' + n).val();

    let baseAmt = qty * rate;
    let discount = 0;
    if (discType === 'PERCENTAGE') {
        discount = baseAmt * (discAmt / 100);
    } else {
        discount = discAmt;
    }
    $('#itemDiscValue_' + n).val(discount.toFixed(2));

    let amtAfterDisc = baseAmt - discount;

    let rowTotal = 0;
    if (rateType === 'W. TAX') {
        rowTotal = amtAfterDisc + (amtAfterDisc * gstPer / 100);
    } else {
        rowTotal = amtAfterDisc; 
    }
    $('#itemTotalDisp_' + n).text(rowTotal.toFixed(2));
    $('#itemTotalInput_' + n).val(rowTotal.toFixed(2));

    recalculateAll();
}

function recalculateAll() {
    let preTax = 0;
    let totalDisc = 0;
    let totalGst = 0;
    const sameState = companyState && customerState
        ? companyState.trim().toLowerCase() === customerState.trim().toLowerCase()
        : true;

    $('#itemsBody tr').each(function () {
        const id = this.id.replace('row_', '');
        if (!id) return;
        const qty = parseFloat($('#itemQuantity_' + id).val()) || 0;
        const rate = parseFloat($('#itemRate_' + id).val()) || 0;
        const gstPer = parseFloat($('#itemGstPer_' + id).val()) || 0;
        const disc = parseFloat($('#itemDiscValue_' + id).val()) || 0;
        const rType = $('#itemRateTypeCheckbox_' + id).val();
        const base = qty * rate;
        const afterDisc = base - disc;
        const gstAmt = (rType === 'W. TAX') ? afterDisc * gstPer / 100 : 0;
        preTax += afterDisc;
        totalDisc += disc;
        totalGst += gstAmt;
    });

    const addCharge = parseFloat($('#addCharge').val()) || 0;
    const lessCharge = parseFloat($('#lessCharge').val()) || 0;

    let rawTotal = preTax + totalGst + addCharge - lessCharge;

    let roundOff = 0;
    if ($('#roundOffToggle').is(':checked')) {
        const rounded = Math.round(rawTotal);
        roundOff = rounded - rawTotal;
        rawTotal = rounded;
    }

    let sgst = 0, cgst = 0, igst = 0;
    if (sameState) {
        sgst = totalGst / 2;
        cgst = totalGst / 2;
    } else {
        igst = totalGst;
    }

    $('#preTaxAmount').val(preTax.toFixed(2));
    $('#totalDiscount').val(totalDisc.toFixed(2));
    $('#SGST').val(sgst.toFixed(2));
    $('#CGST').val(cgst.toFixed(2));
    $('#IGST').val(igst.toFixed(2));
    $('#roundOff').val(roundOff.toFixed(2));
    $('#totalAmount').val(rawTotal.toFixed(2));
    $('#dispPreTax').text(preTax.toFixed(2));
    $('#dispDiscount').text(totalDisc.toFixed(2));
    $('#dispSGST').text(sgst.toFixed(2));
    $('#dispCGST').text(cgst.toFixed(2));
    $('#dispIGST').text(igst.toFixed(2));
    $('#dispRoundOff').text(roundOff.toFixed(2));
    $('#dispTotalAmount').text(rawTotal.toFixed(2));
}

async function loadTerms() {
    try {
        const res = await fetch(apiUrl('termsandconditionlist.php'));
        const data = await res.json();
        const list = Array.isArray(data) ? data : (Array.isArray(data.terms) ? data.terms : (Array.isArray(data.data) ? data.data : []));
        const $dd = $('#termsAndConditionsDD');
        $dd.empty().append('<option value="">Select Option</option>');
        list.forEach(t => {
            $dd.append(`<option value="${t.id || t.terms_id}" data-desc="${t.description || t.terms_desc || ''}">${t.terms_name || t.name || t.text}</option>`);
        });
    } catch (err) {
        console.error('termsandconditionlist.php error:', err);
    }
}

async function loadAmcTypes() {
    try {
        const res = await fetch(apiUrl('amctype.php', { amctype: '' }));
        const data = await res.json();
        const list = Array.isArray(data) ? data : (Array.isArray(data.amctype) ? data.amctype : (Array.isArray(data.data) ? data.data : []));
        const $dd = $('#AMCType');
        $dd.empty().append('<option value="">Select AMC Type</option>');
        list.forEach(a => {
            $dd.append(`<option value="${a.encry_id || a.id}">${a.name || a.amc_type}</option>`);
        });
    } catch (err) {
        console.error('amctype.php error:', err);
    }
}

function handleBillTypeChange() {
    const val = $('#billType').val();
    if (val === 'AMC') {
        $('#amcTypeRow').show();
        loadAmcTypes();
    } else {
        $('#amcTypeRow').hide();
        $('#AMCType').val('');
    }
    if (val === 'INSTALLATION') {
        $('#installationDateRow').show();
    } else {
        $('#installationDateRow').hide();
        $('#installationDate').val('');
    }
}

function openSrNoModal(n) {
    const current = $('#itemserialNumber_' + n).val();
    const val = prompt('Enter Serial Number for row ' + n + ':', current);
    if (val !== null) {
        $('#itemserialNumber_' + n).val(val);
    }
}

$(document).ready(function () {
    loadInvoiceNumber();
    setTodayDate();
    initCustomerDropdown();
    addItemRow();
    $('.btn-add-item').on('click', addItemRow);
    $('#billType').on('change', handleBillTypeChange);
    loadTerms();
    $('#termsAndConditionsDD').on('change', function () {
        const desc = $(this).find(':selected').data('desc') || '';
        $('#termsAndConditionsDesc').val(desc);
    });
    $('#addCharge, #lessCharge').on('input', recalculateAll);
    $('#roundOffToggle').on('change', recalculateAll);
});
