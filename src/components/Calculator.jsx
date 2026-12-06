import React, { useState } from 'react';

const Calculator = () => {
  // Input fields state
  const [type, setType] = useState('SWP');
  const [amount, setAmount] = useState('100000');
  const [swpWithdrawal, setSwpWithdrawal] = useState('1000');
  const [frequency, setFrequency] = useState('monthly');
  const [rate, setRate] = useState('10');
  const [duration, setDuration] = useState('10');
  const [lockIn, setLockIn] = useState('0');

  // Results state - Only gets set when Calculate is triggered
  const [results, setResults] = useState(null);

  // Core Pure Calculation Function
  const calculateValues = ({ pType, pAmount, pWithdrawal, pFreq, pRate, pDuration, pLockIn }) => {
    const r = pRate / 100;
    const periodsPerYear = pFreq === 'monthly' ? 12 : 1;
    const totalPeriods = pDuration * periodsPerYear;
    const periodicRate = r / periodsPerYear;

    let totalInvested = 0;
    let finalBalance = 0;
    let totalWithdrawn = 0;
    let totalProfit = 0;

    if (pRate === 0) {
      if (pType === 'SIP') {
        totalInvested = pAmount * totalPeriods;
        finalBalance = totalInvested;
      } else if (pType === 'LUMPSUM') {
        totalInvested = pAmount;
        finalBalance = pAmount;
      } else if (pType === 'SWP') {
        totalInvested = pAmount;
        totalWithdrawn = Math.min(pAmount, pWithdrawal * totalPeriods);
        finalBalance = Math.max(0, pAmount - totalWithdrawn);
      }
    } else {
      switch (pType) {
        case 'LUMPSUM':
          totalInvested = pAmount;
          finalBalance = pAmount * Math.pow(1 + r, pDuration);
          totalProfit = finalBalance - totalInvested;
          break;

        case 'SIP':
          totalInvested = pAmount * totalPeriods;
          // FV annuity due
          finalBalance =
            pAmount *
            ((Math.pow(1 + periodicRate, totalPeriods) - 1) / periodicRate) *
            (1 + periodicRate);
          totalProfit = finalBalance - totalInvested;
          break;

        case 'SWP':
          totalInvested = pAmount;
          let balance = pAmount;

          for (let i = 0; i < totalPeriods; i++) {
            // Apply return first, then subtract withdrawal
            balance = balance * (1 + periodicRate);
            if (balance >= pWithdrawal) {
              balance -= pWithdrawal;
              totalWithdrawn += pWithdrawal;
            } else {
              totalWithdrawn += balance;
              balance = 0;
              break;
            }
          }

          finalBalance = balance;
          // SWP Total Profit = (All Withdrawn + Residual Balance) - Initial Investment
          totalProfit = totalWithdrawn + finalBalance - totalInvested;
          break;

        default:
          break;
      }
    }

    const returnPercentage = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

    return {
      totalInvested,
      remainingBalance: finalBalance,
      totalWithdrawn,
      totalProfit,
      returnPercentage,
      isLocked: pDuration < pLockIn,
      planType: pType,
      lockInYears: pLockIn
    };
  };

  // Submit Handler: Read directly from the form submit event to GUARANTEE 100% current data
  const handleCalculate = (e) => {
    e.preventDefault();

    // Use FormData to grab whatever is currently physically in the inputs
    const data = new FormData(e.currentTarget);
    const pType = data.get('type');
    const pAmount = parseFloat(data.get('amount')) || 0;
    const pWithdrawal = parseFloat(data.get('swpWithdrawal')) || 0;
    const pFreq = data.get('frequency');
    const pRate = parseFloat(data.get('rate')) || 0;
    const pDuration = parseFloat(data.get('duration')) || 0;
    const pLockIn = parseFloat(data.get('lockIn')) || 0;

    const computed = calculateValues({
      pType,
      pAmount,
      pWithdrawal,
      pFreq,
      pRate,
      pDuration,
      pLockIn
    });

    setResults(computed);
  };

  const formatCurrency = (val) =>
    '₹' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-5">
          <div className="card shadow-sm border-0 rounded-4">
            <div className="card-body p-4">
              <h3 className="card-title text-center mb-4 fw-bold text-dark">
                Financial Calculator
              </h3>

              {/* Warning when lock-in period exceeds duration */}
              {results?.isLocked && (
                <div className="alert alert-warning py-2 small mb-3 border-warning" role="alert">
                  ⚠️ Note: Investment duration is less than the lock-in period ({results.lockInYears} yrs).
                </div>
              )}

              <form onSubmit={handleCalculate}>
                {/* Plan Type */}
                <div className="mb-3">
                  <label className="form-label fw-bold small text-muted">PLAN TYPE</label>
                  <select
                    name="type"
                    className="form-select"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  >
                    <option value="SIP">SIP (Monthly/Periodic Investment)</option>
                    <option value="SWP">SWP (Systematic Withdrawal Plan)</option>
                    <option value="LUMPSUM">Lump Sum (One-time Investment)</option>
                  </select>
                </div>

                {/* Investment Amount */}
                <div className="mb-3">
                  <label className="form-label fw-bold small text-muted">
                    {type === 'SIP' ? 'INSTALLMENT AMOUNT (₹)' : 'INITIAL INVESTMENT (₹)'}
                  </label>
                  <input
                    name="amount"
                    type="number"
                    step="any"
                    className="form-control"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                {/* SWP Withdrawal Amount (Shown only for SWP) */}
                {type === 'SWP' && (
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-muted">WITHDRAWAL PER PERIOD (₹)</label>
                    <input
                      name="swpWithdrawal"
                      type="number"
                      step="any"
                      className="form-control"
                      value={swpWithdrawal}
                      onChange={(e) => setSwpWithdrawal(e.target.value)}
                      required
                    />
                  </div>
                )}

                {/* Frequency */}
                <div className="mb-3">
                  <label className="form-label fw-bold small text-muted">FREQUENCY</label>
                  <select
                    name="frequency"
                    className="form-select"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                {/* Return Rate & Duration */}
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-bold small text-muted">RETURN RATE (% p.a.)</label>
                    <input
                      name="rate"
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={rate}
                      onChange={(e) => setRate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-bold small text-muted">DURATION (YRS)</label>
                    <input
                      name="duration"
                      type="number"
                      step="any"
                      className="form-control"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Lock-In Period */}
                <div className="mb-4">
                  <label className="form-label fw-bold small text-muted">LOCK-IN PERIOD (YRS)</label>
                  <input
                    name="lockIn"
                    type="number"
                    step="any"
                    className="form-control"
                    value={lockIn}
                    onChange={(e) => setLockIn(e.target.value)}
                  />
                </div>

                {/* Action Trigger Button */}
                <button type="submit" className="btn btn-primary w-100 py-2 fw-bold text-uppercase shadow-sm">
                  Calculate
                </button>
              </form>

              {/* TWO OUTPUT BOXES (Show on Click) */}
              {results && (
                <>
                  <div className="row g-3 mt-3">
                    <div className="col-6">
                      <div className="p-3 text-center rounded-3 bg-success-subtle border border-success-subtle h-100 d-flex flex-column justify-content-center">
                        <small className="text-uppercase fw-bold text-success d-block mb-1">
                          Total Return
                        </small>
                        <h4 className="mb-0 fw-bold text-success">
                          {formatCurrency(results.totalProfit)}
                        </h4>
                      </div>
                    </div>

                    <div className="col-6">
                      <div className="p-3 text-center rounded-3 bg-primary-subtle border border-primary-subtle h-100 d-flex flex-column justify-content-center">
                        <small className="text-uppercase fw-bold text-primary d-block mb-1">
                          Return %
                        </small>
                        <h4 className="mb-0 fw-bold text-primary">
                          {results.returnPercentage.toFixed(2)}%
                        </h4>
                      </div>
                    </div>
                  </div>

                  {/* Summary Details */}
                  <div className="bg-light p-3 rounded-3 mt-3 border small">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">Total Invested:</span>
                      <span className="fw-bold">{formatCurrency(results.totalInvested)}</span>
                    </div>

                    {results.planType === 'SWP' && (
                      <div className="d-flex justify-content-between mb-1">
                        <span className="text-muted">Total Withdrawn:</span>
                        <span className="fw-bold text-danger">
                          {formatCurrency(results.totalWithdrawn)}
                        </span>
                      </div>
                    )}

                    <div className="d-flex justify-content-between">
                      <span className="text-muted">
                        {results.planType === 'SWP' ? 'Ending Balance Remaining:' : 'Maturity / Total Value:'}
                      </span>
                      <span className="fw-bold text-dark">
                        {formatCurrency(results.remainingBalance)}
                      </span>
                    </div>
                  </div>
                </>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calculator;
