(function () {
  angular.module('carbonApp', ['ngRoute']).config(['$routeProvider', function ($routeProvider) {
    $routeProvider
      .when('/calc', {
        template: document.getElementById('calcTemplate') ? document.getElementById('calcTemplate').innerHTML : '<div></div>',
        controller: 'HubController',
        controllerAs: 'hub'
      })
      .when('/dashboard', {
        template: document.getElementById('dashboardTemplate') ? document.getElementById('dashboardTemplate').innerHTML : '<div></div>',
        controller: 'HubController',
        controllerAs: 'hub'
      })
      .when('/profile', {
        template: document.getElementById('profileTemplate') ? document.getElementById('profileTemplate').innerHTML : '<div></div>',
        controller: 'HubController',
        controllerAs: 'hub'
      })
      .otherwise({ redirectTo: '/calc' });
  }]);

  angular.module('carbonApp').factory('ApiService', ['$http', function ($http) {
    var base = '';

    function safeUrl(path) {
      return base + path;
    }

    return {
      login: function (payload) {
        return $http.post(safeUrl('/login'), payload);
      },
      register: function (payload) {
        return $http.post(safeUrl('/register'), payload);
      },
      checkDuplicate: function (payload) {
        return $http.post(safeUrl('/checkDuplicate'), payload);
      },
      saveEmission: function (payload) {
        return $http.post(safeUrl('/saveEmission'), payload);
      },
      getUserData: function (userId) {
        return $http.get(safeUrl('/getUserData'), { params: { userId: userId } });
      },
      getMonthlyData: function (userId, year, month) {
        return $http.get(safeUrl('/getMonthlyData'), { params: { userId: userId, year: year, month: month } });
      },
      getYearlyData: function (userId) {
        return $http.get(safeUrl('/getYearlyData'), { params: { userId: userId } });
      }
    };
  }]);

  angular.module('carbonApp').controller('AuthController', ['ApiService', '$window', '$timeout', function (ApiService, $window, $timeout) {
    var vm = this;
    vm.mode = 'login';
    vm.signupStep = 1;
    vm.message = '';
    vm.error = false;
    vm.signupEmail = '';
    vm.emailSecret = '';
    vm.username = '';
    vm.password = '';
    vm.confirmPassword = '';

    vm.setMode = function (mode) {
      vm.mode = mode;
      vm.message = '';
      vm.error = false;
      vm.signupStep = 1;
      vm.username = '';
      vm.password = '';
      vm.confirmPassword = '';
      vm.signupEmail = '';
      vm.emailSecret = '';
    };

    vm.submit = function () {
      vm.message = '';
      vm.error = false;

      if (vm.mode === 'login') {
        if (!vm.username || !vm.password) {
          vm.error = true;
          vm.message = 'Please provide both username and password.';
          return;
        }

        ApiService.login({ username: vm.username.trim(), password: vm.password })
          .then(function (response) {
            var data = response.data;
            $window.sessionStorage.setItem('carbonUser', JSON.stringify(data));
            $window.location.href = 'hub.html';
          })
          .catch(function (error) {
            vm.error = true;
            vm.message = (error.data && error.data.message) || 'Login failed. Check your credentials.';
          });
        return;
      }

      if (vm.mode === 'signup') {
        if (vm.signupStep === 1) {
          if (!vm.signupEmail || !vm.emailSecret || vm.emailSecret.length < 5) {
            vm.error = true;
            vm.message = 'Please provide a valid email and verification password.';
            return;
          }
          vm.error = false;
          vm.message = 'Email verified. Complete username and password to create your account.';
          vm.signupStep = 2;
          return;
        }

        if (vm.signupStep === 2) {
          if (!vm.username || !vm.password || !vm.confirmPassword) {
            vm.error = true;
            vm.message = 'All fields are required for signup.';
            return;
          }
          if (vm.password !== vm.confirmPassword) {
            vm.error = true;
            vm.message = 'Passwords do not match.';
            return;
          }
          if (vm.password.length < 6) {
            vm.error = true;
            vm.message = 'Password must be at least 6 characters.';
            return;
          }

          ApiService.register({ email: vm.signupEmail.trim(), username: vm.username.trim(), password: vm.password })
            .then(function (response) {
              var payload = response.data;
              $window.sessionStorage.setItem('carbonUser', JSON.stringify(payload));
              $window.location.href = 'hub.html';
            })
            .catch(function (error) {
              vm.error = true;
              vm.message = (error.data && error.data.message) || 'Registration failed. Try again with a different username or email.';
            });
        }
      }
    };
  }]);

  angular.module('carbonApp').controller('HubController', ['$scope', '$location', '$window', '$timeout', 'ApiService', function ($scope, $location, $window, $timeout, ApiService) {
    var vm = this;
    vm.user = null;
    vm.section = 'calc';
    vm.months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    vm.calc = { fuel: 0, distance: 0, electricity: 0, month: 'January', year: new Date().getFullYear() };
    vm.calcMessage = 'Auto selected current year. Duplicate month entries are not allowed.';
    vm.dashboard = { years: [], monthOptions: ['All'], year: new Date().getFullYear(), month: 'All', records: [], totalEmissions: 0, averageEmissions: 0, recordCount: 0, selectedMonthRecord: {} };
    vm.profile = { reductionRate: 0, savedRecords: 0, averageFuel: 0, averageDistance: 0, averageElectricity: 0 };
    vm.chartInstances = {};

    vm.init = function () {
      var sessionData = $window.sessionStorage.getItem('carbonUser');
      if (!sessionData) {
        $window.location.href = 'index.html';
        return;
      }
      vm.user = JSON.parse(sessionData);
      vm.section = $location.path().replace('/', '') || 'calc';
      vm.navigate(vm.section);
      vm.loadDashboardData();
      vm.loadProfileData();
    };

    vm.go = function (section) {
      vm.navigate(section);
      $location.path('/' + section);
    };

    vm.navigate = function (section) {
      vm.section = section;
      if (section === 'dashboard') {
        vm.loadDashboardData();
      }
      if (section === 'profile') {
        vm.loadProfileData();
      }
    };

    vm.openResults = function () {
      $window.location.href = 'results.html';
    };

    vm.logout = function () {
      $window.sessionStorage.removeItem('carbonUser');
      $window.location.href = 'index.html';
    };

    vm.submitEmission = function () {
      vm.calcMessage = '';
      if (vm.calc.fuel < 0 || vm.calc.distance < 0 || vm.calc.electricity < 0) {
        vm.calcMessage = 'All values must be zero or positive.';
        return;
      }

      var emissionPayload = {
        userId: vm.user.userId,
        year: vm.calc.year,
        month: vm.calc.month,
        monthIndex: vm.months.indexOf(vm.calc.month),
        fuel: parseFloat(vm.calc.fuel),
        distance: parseFloat(vm.calc.distance),
        electricity: parseFloat(vm.calc.electricity)
      };
      emissionPayload.totalCO2 = parseFloat((emissionPayload.fuel * 2.31 + emissionPayload.distance * 0.12 + emissionPayload.electricity * 0.85).toFixed(2));

      ApiService.checkDuplicate({ userId: emissionPayload.userId, year: emissionPayload.year, month: emissionPayload.month })
        .then(function (response) {
          if (response.data.exists) {
            vm.calcMessage = 'Data already entered for this month.';
            return;
          }
          return ApiService.saveEmission(emissionPayload);
        })
        .then(function (response) {
          if (response && response.data && response.data.success) {
            vm.calcMessage = 'Monthly emission saved. Redirecting to results...';
            $timeout(function () {
              $window.location.href = 'results.html';
            }, 900);
          }
        })
        .catch(function (error) {
          vm.calcMessage = (error.data && error.data.message) || 'Unable to save emission. Please try again.';
        });
    };

    vm.loadDashboardData = function () {
      ApiService.getYearlyData(vm.user.userId)
        .then(function (response) {
          var data = response.data;
          vm.dashboard.years = data.years.length ? data.years : [new Date().getFullYear()];
          if (vm.dashboard.years.indexOf(vm.dashboard.year) < 0) {
            vm.dashboard.year = vm.dashboard.years[vm.dashboard.years.length - 1];
          }
          vm.dashboard.monthOptions = ['All'].concat(vm.months);
          vm.dashboard.records = data.records || [];
          vm.dashboard.recordCount = vm.dashboard.records.length;
          vm.updateDashboard();
          vm.renderDashboardCharts();
        })
        .catch(function () {
          vm.dashboard.recordCount = 0;
          vm.dashboard.totalEmissions = 0;
          vm.dashboard.averageEmissions = 0;
          vm.dashboard.selectedMonthRecord = {};
        });
    };

    vm.updateDashboard = function () {
      var filtered = vm.dashboard.records.filter(function (record) {
        return record.year === vm.dashboard.year && (vm.dashboard.month === 'All' || record.month === vm.dashboard.month);
      });
      vm.dashboard.totalEmissions = filtered.reduce(function (sum, item) {
        return sum + item.totalCO2;
      }, 0);
      vm.dashboard.recordCount = filtered.length;
      vm.dashboard.averageEmissions = vm.dashboard.recordCount ? vm.dashboard.totalEmissions / vm.dashboard.recordCount : 0;
      vm.dashboard.selectedMonthRecord = filtered.length
        ? filtered[filtered.length - 1]
        : { message: 'No data available for this selection.', fuel: 0, distance: 0, electricity: 0, totalCO2: 0 };
      $timeout(vm.renderDashboardCharts, 100);
    };

    vm.loadProfileData = function () {
      ApiService.getUserData(vm.user.userId)
        .then(function (response) {
          var profile = response.data;
          vm.profile.reductionRate = profile.reductionRate || 0;
          vm.profile.savedRecords = profile.records.length || 0;
          vm.profile.averageFuel = profile.averageFuel || 0;
          vm.profile.averageDistance = profile.averageDistance || 0;
          vm.profile.averageElectricity = profile.averageElectricity || 0;
          $timeout(vm.renderProfileChart, 120);
        })
        .catch(function () {
          vm.profile = { reductionRate: 0, savedRecords: 0, averageFuel: 0, averageDistance: 0, averageElectricity: 0 };
        });
    };

    vm.renderDashboardCharts = function () {
      var months = vm.months;
      var year = vm.dashboard.year;
      var records = vm.dashboard.records.filter(function (item) {
        return item.year === year;
      });
      var totalsByMonth = months.map(function (label) {
        var found = records.find(function (entry) {
          return entry.month === label;
        });
        return found ? found.totalCO2 : 0;
      });
      var yearlyTotals = vm.dashboard.years.map(function (value) {
        return vm.dashboard.records
          .filter(function (entry) {
            return entry.year === value;
          })
          .reduce(function (sum, item) {
            return sum + item.totalCO2;
          }, 0);
      });

      if (vm.chartInstances.dashboardMonthly) {
        vm.chartInstances.dashboardMonthly.destroy();
      }
      if (vm.chartInstances.dashboardYearly) {
        vm.chartInstances.dashboardYearly.destroy();
      }

      var ctxMonthly = document.getElementById('dashboardMonthlyChart');
      if (ctxMonthly) {
        vm.chartInstances.dashboardMonthly = new Chart(ctxMonthly, {
          type: 'line',
          data: {
            labels: months,
            datasets: [
              {
                label: 'CO2 per month',
                data: totalsByMonth,
                borderColor: '#62d2a2',
                backgroundColor: 'rgba(98, 210, 162, 0.22)',
                tension: 0.35,
                fill: true,
                pointRadius: 4
              }
            ]
          },
          options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: '#d9e5db' } },
              y: { ticks: { color: '#d9e5db' } }
            }
          }
        });
      }

      var ctxYearly = document.getElementById('dashboardYearlyChart');
      if (ctxYearly) {
        vm.chartInstances.dashboardYearly = new Chart(ctxYearly, {
          type: 'line',
          data: {
            labels: vm.dashboard.years,
            datasets: [
              {
                label: 'Yearly total CO2',
                data: yearlyTotals,
                borderColor: '#f8fafc',
                backgroundColor: 'rgba(248, 250, 252, 0.18)',
                tension: 0.35,
                fill: true,
                pointRadius: 4
              }
            ]
          },
          options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: '#d9e5db' } },
              y: { ticks: { color: '#d9e5db' } }
            }
          }
        });
      }
    };

    vm.renderProfileChart = function () {
      var values = [vm.profile.averageFuel, vm.profile.averageDistance, vm.profile.averageElectricity];
      if (vm.chartInstances.profilePie) {
        vm.chartInstances.profilePie.destroy();
      }
      var ctx = document.getElementById('profilePieChart');
      if (ctx) {
        vm.chartInstances.profilePie = new Chart(ctx, {
          type: 'pie',
          data: {
            labels: ['Fuel', 'Travel', 'Electricity'],
            datasets: [{ data: values, backgroundColor: ['#62d2a2', '#7dd3fc', '#f9a8d4'] }]
          },
          options: {
            responsive: true,
            plugins: { legend: { position: 'bottom', labels: { color: '#f8fafc' } } }
          }
        });
      }
    };

    vm.init();
  }]);

  angular.module('carbonApp').controller('ResultsController', ['$window', '$timeout', 'ApiService', function ($window, $timeout, ApiService) {
    var vm = this;
    vm.user = null;
    vm.summary = { totalCO2: 0, month: '', year: '', topSourceLabel: 'N/A', suggestionTitle: 'No data yet', suggestionMessage: '', suggestionTips: [] };
    vm.animatedTotal = 0;
    vm.suggestionCards = [];
    vm.chartInstances = {};

    vm.init = function () {
      var sessionData = $window.sessionStorage.getItem('carbonUser');
      if (!sessionData) {
        $window.location.href = 'index.html';
        return;
      }
      vm.user = JSON.parse(sessionData);
      vm.loadResults();
    };

    vm.goBack = function () {
      $window.location.href = 'hub.html';
    };

    vm.logout = function () {
      $window.sessionStorage.removeItem('carbonUser');
      $window.location.href = 'index.html';
    };

    vm.loadResults = function () {
      ApiService.getYearlyData(vm.user.userId)
        .then(function (response) {
          var raw = response.data.records || [];
          if (!raw.length) {
            vm.summary.suggestionTitle = 'No data available';
            vm.summary.suggestionMessage = 'Submit your first monthly emission record from the dashboard.';
            return;
          }
          var latest = raw[raw.length - 1];
          vm.summary.totalCO2 = latest.totalCO2;
          vm.summary.month = latest.month;
          vm.summary.year = latest.year;
          var sources = [
            { key: 'fuel', label: 'Fuel', value: latest.fuel },
            { key: 'distance', label: 'Travel', value: latest.distance },
            { key: 'electricity', label: 'Electricity', value: latest.electricity }
          ];
          var totals = {
            fuel: latest.fuel * 2.31,
            distance: latest.distance * 0.12,
            electricity: latest.electricity * 0.85
          };
          var highestKey = Object.keys(totals).reduce(function (best, current) {
            return totals[current] > totals[best] ? current : best;
          }, 'fuel');
          var advice = {
            fuel: {
              title: 'Fuel usage is highest',
              message: 'Reduce fuel usage and use public transport wherever possible.',
              tips: ['Combine errands and commute less often.', 'Keep your vehicle tuned and tires inflated.', 'Choose carpooling or transit on high-mileage days.']
            },
            distance: {
              title: 'Travel emissions are highest',
              message: 'Long-distance travel is the primary driver. Reduce unnecessary trips.',
              tips: ['Plan routes carefully and avoid one-off journeys.', 'Use public transport for longer routes.', 'Work remotely when it reduces travel.']
            },
            electricity: {
              title: 'Electricity use is highest',
              message: 'Energy-efficient appliances and smarter load management will lower your footprint.',
              tips: ['Switch to LED lighting and efficient appliances.', 'Unplug devices when not in use.', 'Optimize heating and cooling schedules.']
            }
          };
          vm.summary.topSourceLabel = advice[highestKey].title;
          vm.summary.suggestionTitle = advice[highestKey].title;
          vm.summary.suggestionMessage = advice[highestKey].message;
          vm.summary.suggestionTips = advice[highestKey].tips;
          vm.suggestionCards = [
            { label: 'Fuel', heading: 'Fuel Insight', message: 'Direct combustion emissions from your monthly fuel usage.', value: totals.fuel },
            { label: 'Travel', heading: 'Travel Insight', message: 'Emissions from distance traveled by vehicle.', value: totals.distance },
            { label: 'Electricity', heading: 'Electricity Insight', message: 'Emissions from monthly power consumption.', value: totals.electricity }
          ];
          vm.renderResultsCharts(raw);
          vm.animateTotal();
        })
        .catch(function () {
          vm.summary.suggestionTitle = 'Unable to load results';
          vm.summary.suggestionMessage = 'Check your connection and ensure your session is active.';
        });
    };

    vm.renderResultsCharts = function (records) {
      var months = records.map(function (record) {
        return record.month + ' ' + record.year;
      });
      var emissions = records.map(function (record) {
        return record.totalCO2;
      });
      var yearlyTotals = {};
      records.forEach(function (record) {
        yearlyTotals[record.year] = (yearlyTotals[record.year] || 0) + record.totalCO2;
      });
      var yearLabels = Object.keys(yearlyTotals);
      var yearValues = yearLabels.map(function (year) {
        return yearlyTotals[year];
      });

      if (vm.chartInstances.resultsMonthly) {
        vm.chartInstances.resultsMonthly.destroy();
      }
      if (vm.chartInstances.resultsYearly) {
        vm.chartInstances.resultsYearly.destroy();
      }

      var ctxMonthly = document.getElementById('resultsMonthlyChart');
      if (ctxMonthly) {
        vm.chartInstances.resultsMonthly = new Chart(ctxMonthly, {
          type: 'line',
          data: {
            labels: months,
            datasets: [{ label: 'CO2 Emissions', data: emissions, borderColor: '#62d2a2', backgroundColor: 'rgba(98, 210, 162, 0.22)', fill: true, tension: 0.35, pointRadius: 4 }]
          },
          options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#d9e5db' } }, y: { ticks: { color: '#d9e5db' } } } }
        });
      }

      var ctxYearly = document.getElementById('resultsYearlyChart');
      if (ctxYearly) {
        vm.chartInstances.resultsYearly = new Chart(ctxYearly, {
          type: 'line',
          data: {
            labels: yearLabels,
            datasets: [{ label: 'Yearly total CO2', data: yearValues, borderColor: '#f8fafc', backgroundColor: 'rgba(248, 250, 252, 0.16)', fill: true, tension: 0.35, pointRadius: 4 }]
          },
          options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#d9e5db' } }, y: { ticks: { color: '#d9e5db' } } } }
        });
      }
    };

    vm.animateTotal = function () {
      var target = vm.summary.totalCO2;
      var current = 0;
      var steps = 60;
      var increment = target / steps;

      function step() {
        current += increment;
        vm.animatedTotal = current > target ? target : current;
        if (current < target) {
          $timeout(step, 16);
        }
      }
      step();
    };

    vm.init();
  }]);
})();
