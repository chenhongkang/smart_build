class UkeyCert {
    certId = "";
    keysn = "";
    hashAlg = "0x80000006";
    sign = "";

    getEsKeyCert() {
        return (window as any)
            .esKeyEnumCert()
            .then((data: any) => {
                return (this.certId = data.split("||")[0]);
            })
            .catch(() => {
                return false;
            });
    }

    getKeySn(certId: string) {
        return (window as any)
            .esKeyGetSnByCert(certId)
            .then(async (data: any) => {
                this.keysn = data;
                // 第三方验证ukey
                const verifyRes = await (window as any).esKeyVerifyPin(this.keysn, "6", "").catch((err: any) => {
                    return err;
                });
                return verifyRes ? "" : this.keysn;
            })
            .catch(() => {
                return "";
            });
    }

    getSign(random: string) {
        const base64Random = window.btoa(unescape(encodeURIComponent(random)));
        return (window as any)
            .esKeySign(this.certId, this.hashAlg, base64Random)
            .then((data: any) => {
                return (this.sign = data);
            })
            .catch(() => {
                return "";
            });
    }

    OnExportCert(certId: string) {
        return (window as any)
            .esKeyReadCert(certId, true)
            .then(function(data: any) {
                return data;
            })
            .catch(() => {
                return "";
            });
    }
}

let ukeyCert = new UkeyCert();

export default ukeyCert;
