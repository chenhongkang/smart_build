console.log("esstd_usbkey_low_version.js begins");
var esUsbKey = null;
var g_isLoad = false;

function esKeyInitialize()
{
	// npapi插件: id请根据项目实际进行修改
	var npapi = "<embed id=\"usbkeyPlugin\" type=\"application/x-npesstdusbkeytool\" style=\"height: 0px; width: 0px\">";

	if( g_isLoad ) {
		return;
	}
	esUsbKey = null;
	
	if ( esOsIsMac() ) {
		if ( !esSafariIs12Plus() ) {
			// 使用npapi
			document.getElementById("npKeyShieldAgent").innerHTML = npapi;
			esUsbKey = document.getElementById("usbkeyPlugin");
		}
	} else if ( esOsIsWindows() ) {
		if ( esIsIE() ) {
			// IE浏览器
			// Tips: 控件id请根据项目实际进行修改
			document.getElementById("npKeyShieldAgent").innerHTML = "<object id=\"usbkeyPlugin\" classid=\"clsid:EE6BB06D-BBB3-4EF5-A708-25CC5FB2356E\" codebase=\"EsStdCtrl.cab\"></object>";
			document.write("<script type = 'text/javascript' src = 'bluebird.min.js'><\/script>");
			esUsbKey = document.getElementById("usbkeyPlugin");
		} else if ( !(esIsEdge() || esChromeIs42Plus() || esFirefoxIs52Plus()) ) {
			// 使用npapi
			// Tips: 插件id请根据项目实际进行修改
			document.getElementById("npKeyShieldAgent").innerHTML = npapi;
			esUsbKey = document.getElementById("usbkeyPlugin");
		}
	}
	
	if ( null == esUsbKey ) {
		alert("This browser is not supported now!");
		return;
	}
	
	g_isLoad = true;
}

// ie/npapi版本获取错误信息
// 优先从接口内获取，不然就使用入参传入的之前捕获的异常信息
function GetErrorMsg(esObj, e)
{
	var errMsg;
	var type = typeof(e.message);
	
	if ( "string" == type ) {
		errMsg = e.message;
	} else if ( "string" == typeof(e) ) {
		errMsg = e;
	} else {
		errMsg = "";
	}
	
	try {
		var err = esObj.esGetErrorMessage();
		if ( err.length > 0 ) {
			errMsg = err;
		}
	}
	catch(err) {
	}
	
	return errMsg;
}

// device operation
function esKeyEnum()
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyEnum();
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyInit(sn)
{
	var ret = "";
	try {
		esUsbKey.esKeyInit(sn);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyGetPinMaxRetry(sn, pinType)
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyGetPinMaxRetry(sn, pinType);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyGetPinRetry(sn, pinType)
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyGetPinRetry(sn, pinType);
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyCheckDefaultPin(sn, pinType)
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyCheckDefaultPin(sn, pinType);
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyVerifyPin(sn, pinType, pin)
{
	var ret = "";
	try {
		esUsbKey.esKeyVerifyPin(sn, pinType, pin);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyChangePin(sn, pinType, oldPin, newPin)
{
	var ret = "";
	try {
		esUsbKey.esKeyChangePin(sn, pinType, oldPin, newPin);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyUnblockPin(sn, soPin, userPin)
{
	var ret = "";
	try {
		esUsbKey.esKeyUnblockPin(sn, soPin, userPin);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyHash(hashAlg, msg)
{
	var ret = "";
	try {
		hashAlg  = parseInt(hashAlg, 16);
		ret = esUsbKey.esKeyHash(hashAlg, msg);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

// certRequest
function esKeyGenKeyPair(sn, certType, keyLimit)
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyGenKeyPair(sn, certType, keyLimit);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esConstructCertReqInfo(certType, dn, pubKeySign, pubKeyWrap)
{
	var ret = "";
	try {
		ret = esUsbKey.esConstructCertReqInfo(certType, dn, pubKeySign, pubKeyWrap);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

// cert_usage
function esKeyEnumCert()
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyEnumCert();
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeySelectCertByDlg()
{
	var ret = "";
	try {
		ret = esUsbKey.esKeySelectCertByDlg();
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyGetSnByCert(dn)
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyGetSnByCert(dn);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esVerifySignature(cert, hashAlg, data, signature)
{
	var ret = "";
	try {
		var bSuccess = false
		hashAlg  = parseInt(hashAlg, 16);
		bSuccess = esUsbKey.esVerifySignature(cert, hashAlg, data, signature);
		if( !bSuccess) {
			throw esUsbKey.esGetErrorMessage();
		}
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyReadCert(dn, signCert)
{
	var ret = "";
	try {
		ret = esUsbKey.esKeyReadCert(dn, signCert);
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esReadFile(file)
{
	var ret = "";
	try {
		ret = esUsbKey.esReadFile(file);
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

// certRequest
function esKeySign(certDn, hashAlg, inputMsg)
{
	var ret = "";
	try {
		if( null == certDn ) {
			certDn = "";
		}
		hashAlg = parseInt(hashAlg, 16);
		ret = esUsbKey.esKeySign(certDn, hashAlg, inputMsg);
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esConstructP10(reqInfo, signCertReq, hashAlg)
{
	var ret = "";
	try {
		hashAlg = parseInt(hashAlg, 16);
		ret = esUsbKey.esConstructP10(reqInfo, signCertReq, hashAlg);
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esIssueCert(p10)
{
	var ret = "";
	try {
		ret = esUsbKey.esIssueCert(p10);
	} catch (e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyImportCert(signCert, symmkey, prikey, encCert)
{
	var ret = "";
	try {
		if ( null == signCert ) { signCert = "" };
		if ( null == symmkey ) { symmkey = "" };
		if ( null == prikey ) { prikey = "" };
		if ( null == encCert ) { encCert = "" };
		esUsbKey.esKeyImportCert(signCert, symmkey, prikey, encCert);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyAsymEnc(dn, inputData)
{
	var ret = "";
	
	try {
		if( null == dn ) {
			dn = "";
		}
		if( null == inputData ) {
			inputData = "";
		}
		ret = esUsbKey.esKeyAsymEnc(dn, inputData);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

function esKeyAsymDec(dn, inputData)
{
	var ret = "";
	
	try {
		if( null == dn ) {
			dn = "";
		}
		if( null == inputData ) {
			inputData = "";
		}
		ret = esUsbKey.esKeyAsymDec(dn, inputData);
	} catch(e) {
		throw GetErrorMsg(esUsbKey, e);
	}
	
	return ret;
}

console.log("esstd_usbkey_low_version.js ends");
