import React from "react";

export default function Footer() {
    return (
        <footer className="mt-24 border-t border-[#E5E7E3] bg-[#F3F4F1]">
            <div className="container-app py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
                <div>
                    <div className="flex items-center gap-2 mb-3">
                        <span className="w-8 h-8 rounded-md bg-[#C8553D] flex items-center justify-center text-white font-black">
                            S
                        </span>
                        <span className="font-display font-black text-xl">SupplyLink</span>
                    </div>
                    <p className="text-sm text-[#5C6661] max-w-xs">
                        The smart B2B gateway for Rwandan businesses. Wholesale made simple.
                    </p>
                </div>
                <div>
                    <div className="overline mb-3">Marketplace</div>
                    <ul className="space-y-2 text-sm">
                        <li>Products</li>
                        <li>Suppliers</li>
                        <li>Categories</li>
                    </ul>
                </div>
                <div>
                    <div className="overline mb-3">Payments</div>
                    <ul className="space-y-2 text-sm">
                        <li>MTN MoMo</li>
                        <li>Airtel Money</li>
                        <li>Cash on delivery (coming soon)</li>
                    </ul>
                </div>
                <div>
                    <div className="overline mb-3">Support</div>
                    <ul className="space-y-2 text-sm">
                        <li>support@supplylink.rw</li>
                        <li>+250 788 000 000</li>
                        <li>Kigali, Rwanda</li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-[#E5E7E3] py-4 text-center text-xs text-[#5C6661]">
                © {new Date().getFullYear()} SupplyLink Rwanda. All rights reserved.
            </div>
        </footer>
    );
}
