import React, { useEffect, useRef, useState } from 'react';
import { db } from '../services/db'; // Updated import
import { BusPass } from '../types';
import { Camera, CheckCircle, XCircle, RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';

const ConductorScanner = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [scanResult, setScanResult] = useState<{
    valid: boolean;
    message: string;
    pass?: BusPass;
  } | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    
    const startCamera = async () => {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Camera access denied or not available", err);
        }
    };

    if (scanning) {
        startCamera();
    }

    return () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
    };
  }, [scanning]);

  // Simulate scanning action
  const simulateScan = async () => {
    setVerifying(true);
    // Get a random pass from DB to simulate a successful scan
    const allPasses = await db.getPasses();
    const randomPass = allPasses.length > 0 ? allPasses[Math.floor(Math.random() * allPasses.length)] : null;
    
    // Simulate valid scan if passes exist, else mock a bad one
    if (randomPass) {
        // 80% chance of scanning the valid pass found, 20% chance of random junk
        if (Math.random() > 0.2) {
             const result = await db.validatePass(randomPass.qrCodeData);
             setScanResult(result);
        } else {
             setScanResult({ valid: false, message: 'Invalid QR Token' });
        }
    } else {
        setScanResult({ valid: false, message: 'No valid passes in system DB to simulate.' });
    }
    setVerifying(false);
    setScanning(false);
  };

  const resetScanner = () => {
    setScanResult(null);
    setScanning(true);
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
        <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
            <h2 className="font-bold flex items-center"><Camera className="mr-2" /> QR Verification</h2>
            <span className="text-xs bg-slate-700 px-2 py-1 rounded">Live Mode</span>
        </div>

        <div className="relative aspect-[3/4] bg-black">
           {scanning ? (
              <>
                 <video 
                   ref={videoRef} 
                   autoPlay 
                   playsInline 
                   className="w-full h-full object-cover opacity-80"
                 />
                 <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-64 h-64 border-2 border-indigo-500 rounded-xl relative animate-pulse">
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-indigo-400 -mt-1 -ml-1"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-indigo-400 -mt-1 -mr-1"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-indigo-400 -mb-1 -ml-1"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-indigo-400 -mb-1 -mr-1"></div>
                        
                        <div className="absolute inset-0 flex items-center justify-center">
                            {verifying ? <Loader2 className="animate-spin text-white w-8 h-8" /> : (
                                <button 
                                    onClick={simulateScan} 
                                    className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-4 py-2 rounded-full text-sm hover:bg-white/20 transition"
                                >
                                    Tap to Simulate Scan
                                </button>
                            )}
                        </div>
                    </div>
                 </div>
                 <p className="absolute bottom-8 left-0 right-0 text-center text-white/80 text-sm">Align QR code within frame</p>
              </>
           ) : (
              <div className={`w-full h-full flex flex-col items-center justify-center p-8 text-center ${scanResult?.valid ? 'bg-green-50' : 'bg-red-50'}`}>
                 {scanResult?.valid ? (
                    <>
                        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4 text-green-600">
                            <CheckCircle size={48} />
                        </div>
                        <h3 className="text-2xl font-bold text-green-800 mb-1">Access Granted</h3>
                        <p className="text-green-600 mb-6 font-medium">Valid Pass</p>
                        
                        {scanResult.pass && (
                            <div className="bg-white p-4 rounded-xl shadow-sm border border-green-200 w-full text-left">
                                <div className="flex items-center space-x-3 mb-3">
                                    <img src={scanResult.pass.photoUrl} className="w-12 h-12 rounded-full bg-slate-200 object-cover" />
                                    <div>
                                        <p className="font-bold text-slate-800">{scanResult.pass.userName}</p>
                                        <p className="text-xs text-slate-500 uppercase">{scanResult.pass.source} → {scanResult.pass.destination}</p>
                                    </div>
                                </div>
                                <div className="text-sm space-y-1 text-slate-600">
                                    <p>Exp: <span className="font-semibold">{new Date(scanResult.pass.validTill).toLocaleDateString()}</span></p>
                                    <p className="text-xs text-slate-400 font-mono">{scanResult.pass.id}</p>
                                </div>
                            </div>
                        )}
                    </>
                 ) : (
                    <>
                        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600">
                            <XCircle size={48} />
                        </div>
                        <h3 className="text-2xl font-bold text-red-800 mb-1">Access Denied</h3>
                        <p className="text-red-600 mb-2 font-medium">{scanResult?.message}</p>
                        <div className="flex items-center text-red-500 text-sm">
                            <AlertTriangle size={16} className="mr-1" />
                            <span>Report this incident if persistent</span>
                        </div>
                    </>
                 )}

                 <button 
                    onClick={resetScanner}
                    className="mt-8 bg-slate-900 text-white px-8 py-3 rounded-xl font-semibold flex items-center hover:bg-slate-800 transition-colors"
                 >
                    <RefreshCw className="mr-2 w-5 h-5" /> Scan Next
                 </button>
              </div>
           )}
        </div>
      </div>
      
      <div className="mt-6 text-center text-slate-500 text-sm">
        <p>Ensure scanning environment is well-lit.</p>
        <p>Keep the device steady for faster verification.</p>
      </div>
    </div>
  );
};

export default ConductorScanner;